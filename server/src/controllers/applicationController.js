import mongoose from 'mongoose'
import JobApplication, {
  APPLICATION_STATUSES,
} from '../models/JobApplication.js'
import { buildOwnedApplicationFilter } from '../utils/applicationQuery.js'

const editableFields = [
  'companyName',
  'role',
  'location',
  'applicationDate',
  'status',
  'notes',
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

export async function listApplications(req, res) {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
  const status = typeof req.query.status === 'string' ? req.query.status : ''
  const filter = buildOwnedApplicationFilter({
    search,
    status,
    userId: req.user._id,
  })
  const applications = await JobApplication.find(filter).sort({
    applicationDate: -1,
    createdAt: -1,
  })

  res.json({ applications })
}

export async function getApplicationStats(req, res) {
  const userId = req.user._id
  const [total, groupedCounts] = await Promise.all([
    JobApplication.countDocuments({ user: userId }),
    JobApplication.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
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
  const application = await JobApplication.create({
    ...getEditableFields(req.body),
    user: req.user._id,
  })
  res.status(201).json({ application })
}

export async function updateApplication(req, res) {
  validateId(req.params.id)
  const application = await JobApplication.findByIdAndUpdate(
    { _id: req.params.id, user: req.user._id },
    getEditableFields(req.body),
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
