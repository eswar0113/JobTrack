import mongoose from 'mongoose'
import JobApplication, {
  APPLICATION_STATUSES,
} from '../models/JobApplication.js'
import {
  buildOwnedApplicationFilter,
  makeMonthlyApplicationCounts,
  parseActivityDays,
  parsePagination,
} from '../utils/applicationQuery.js'

const editableFields = [
  'companyName',
  'role',
  'location',
  'applicationDate',
  'status',
  'notes',
  'source',
  'jobUrl',
  'interviewDate',
  'interviewDetails',
  'followUpDate',
]

function getEditableFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const error = new Error('Request body must be a JSON object.')
    error.statusCode = 400
    throw error
  }

  return Object.fromEntries(
    editableFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]]),
  )
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error('Application ID is not valid.')
    error.statusCode = 400
    throw error
  }
}

function dateValue(value) {
  if (value === undefined || value === null || value === '') return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.getTime()
}

export async function listApplications(req, res) {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
  const status = typeof req.query.status === 'string' ? req.query.status : ''
  const filter = buildOwnedApplicationFilter({
    search,
    status,
    userId: req.user._id,
  })
  const pagination = parsePagination(req.query)
  const [applications, total] = await Promise.all([
    JobApplication.find(filter)
      .sort({ applicationDate: -1, createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    JobApplication.countDocuments(filter),
  ])

  res.json({
    applications,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit),
    },
  })
}

export async function getApplicationStats(req, res) {
  const userId = req.user._id
  const [total, groupedCounts, monthlyCounts] = await Promise.all([
    JobApplication.countDocuments({ user: userId }),
    JobApplication.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    JobApplication.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m',
              date: '$applicationDate',
              timezone: 'UTC',
            },
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ])
  const counts = Object.fromEntries(
    groupedCounts.map(({ _id, count }) => [_id, count]),
  )

  res.json({
    total,
    applied: counts.Applied || 0,
    interviews: counts.Interview || 0,
    selected: counts.Selected || 0,
    rejected: counts.Rejected || 0,
    monthlyApplications: makeMonthlyApplicationCounts(monthlyCounts),
  })
}

export async function getApplicationSuggestions(req, res) {
  const [suggestions] = await JobApplication.aggregate([
    { $match: { user: req.user._id } },
    {
      $group: {
        _id: null,
        companyNames: { $addToSet: '$companyName' },
        roles: { $addToSet: '$role' },
        locations: { $addToSet: '$location' },
      },
    },
    {
      $project: {
        _id: 0,
        companyNames: 1,
        roles: 1,
        locations: 1,
      },
    },
  ])

  return res.json({
    suggestions: suggestions || {
      companyNames: [],
      roles: [],
      locations: [],
    },
  })
}

export async function getApplication(req, res) {
  validateId(req.params.id)
  const application = await JobApplication.findOne({
    _id: req.params.id,
    user: req.user._id,
  })
  if (!application) {
    return res.status(404).json({ message: 'Application not found.' })
  }
  return res.json({ application })
}

export async function createApplication(req, res) {
  const now = new Date()
  const application = await JobApplication.create({
    ...getEditableFields(req.body),
    user: req.user._id,
    activity: [{ type: 'created', at: now }],
  })
  res.status(201).json({ application })
}

export async function updateApplication(req, res) {
  validateId(req.params.id)
  const updates = getEditableFields(req.body)
  const current = await JobApplication.findOne({
    _id: req.params.id,
    user: req.user._id,
  })
  if (!current) {
    return res.status(404).json({ message: 'Application not found.' })
  }

  const activity = []
  if (updates.status && updates.status !== current.status) {
    activity.push({
      type: 'status_changed',
      fromStatus: current.status,
      toStatus: updates.status,
      at: new Date(),
    })
  }
  if (
    Object.hasOwn(updates, 'interviewDate') &&
    dateValue(updates.interviewDate) !== dateValue(current.interviewDate)
  ) {
    activity.push({ type: 'interview_updated', at: new Date() })
  }
  if (
    Object.hasOwn(updates, 'followUpDate') &&
    dateValue(updates.followUpDate) !== dateValue(current.followUpDate)
  ) {
    activity.push({ type: 'follow_up_updated', at: new Date() })
  }
  if (Object.hasOwn(updates, 'notes') && updates.notes !== current.notes) {
    activity.push({
      type: 'note_added',
      note: 'Application notes updated.',
      at: new Date(),
    })
  }

  const update = { $set: updates }
  if (activity.length) update.$push = { activity: { $each: activity } }
  const application = await JobApplication.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    update,
    { new: true, runValidators: true },
  )
  if (!application) {
    return res.status(404).json({ message: 'Application not found.' })
  }
  return res.json({ application })
}

export async function updateApplicationStatus(req, res) {
  const status = req.body?.status
  if (!APPLICATION_STATUSES.includes(status)) {
    return res.status(400).json({
      message: 'Status must be Applied, Interview, Selected, or Rejected.',
    })
  }
  req.body = { status }
  return updateApplication(req, res)
}

export async function deleteApplication(req, res) {
  validateId(req.params.id)
  const application = await JobApplication.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  })
  if (!application) {
    return res.status(404).json({ message: 'Application not found.' })
  }
  return res.status(204).end()
}

export async function addApplicationActivity(req, res) {
  validateId(req.params.id)
  if (
    !req.body ||
    typeof req.body !== 'object' ||
    Array.isArray(req.body) ||
    req.body.type !== 'note_added' ||
    typeof req.body.note !== 'string' ||
    !req.body.note.trim() ||
    req.body.note.length > 1000
  ) {
    return res.status(400).json({
      message: 'Activity requires a note of 1 to 1000 characters.',
    })
  }

  const activity = {
    type: 'note_added',
    note: req.body.note.trim(),
    at: new Date(),
  }
  const application = await JobApplication.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $push: { activity } },
    { new: true, runValidators: true },
  )
  if (!application) {
    return res.status(404).json({ message: 'Application not found.' })
  }

  return res.status(201).json({
    activity: application.activity[application.activity.length - 1],
  })
}

export async function getUpcomingActivities(req, res) {
  const days = parseActivityDays(req.query.days)
  const now = new Date()
  const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
  const applications = await JobApplication.find({
    user: req.user._id,
    $or: [
      {
        status: 'Interview',
        interviewDate: { $gte: now, $lte: until },
      },
      {
        status: { $in: ['Applied', 'Interview'] },
        followUpDate: { $gte: now, $lte: until },
      },
    ],
  })
    .select('status companyName role interviewDate interviewDetails followUpDate')
    .sort({ interviewDate: 1, followUpDate: 1 })

  const activities = applications.flatMap((application) => {
    const result = []
    if (
      application.status === 'Interview' &&
      application.interviewDate >= now &&
      application.interviewDate <= until
    ) {
      result.push({
        type: 'interview',
        date: application.interviewDate,
        details: application.interviewDetails,
        applicationId: application._id,
        companyName: application.companyName,
        role: application.role,
      })
    }
    if (
      ['Applied', 'Interview'].includes(application.status) &&
      application.followUpDate >= now &&
      application.followUpDate <= until
    ) {
      result.push({
        type: 'follow_up',
        date: application.followUpDate,
        applicationId: application._id,
        companyName: application.companyName,
        role: application.role,
      })
    }
    return result
  }).sort((left, right) => left.date - right.date)

  return res.json({ activities })
}
