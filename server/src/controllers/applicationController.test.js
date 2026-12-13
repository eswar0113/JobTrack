import assert from 'node:assert/strict'
import test from 'node:test'
import JobApplication from '../models/JobApplication.js'
import {
  addApplicationActivity,
  createApplication,
  deleteApplication,
  getApplication,
  getApplicationSuggestions,
  getUpcomingActivities,
  listApplications,
  updateApplication,
} from './applicationController.js'

test('application suggestions return distinct values scoped to the signed-in user', async () => {
  const originalAggregate = JobApplication.aggregate
  let pipeline
  JobApplication.aggregate = async (value) => {
    pipeline = value
    return [{
      companyNames: ['Acme'],
      roles: ['Engineer'],
      locations: ['Remote'],
    }]
  }

  try {
    const req = { user: { _id: '507f1f77bcf86cd799439012' } }
    const res = {
      json(body) {
        this.body = body
        return this
      },
    }

    await getApplicationSuggestions(req, res)

    assert.deepEqual(pipeline[0], { $match: { user: req.user._id } })
    assert.deepEqual(res.body.suggestions, {
      companyNames: ['Acme'],
      roles: ['Engineer'],
      locations: ['Remote'],
    })

    JobApplication.aggregate = async () => []
    await getApplicationSuggestions(req, res)
    assert.deepEqual(res.body.suggestions, {
      companyNames: [],
      roles: [],
      locations: [],
    })
  } finally {
    JobApplication.aggregate = originalAggregate
  }
})

test('application updates use both application ID and owner in the query', async () => {
  const originalFindOne = JobApplication.findOne
  const originalFindOneAndUpdate = JobApplication.findOneAndUpdate
  const originalFindByIdAndUpdate = JobApplication.findByIdAndUpdate
  const queryCalls = []
  JobApplication.findOne = async () => ({
    status: 'Applied',
    interviewDate: undefined,
    followUpDate: undefined,
    notes: '',
  })

  JobApplication.findOneAndUpdate = async (...args) => {
    queryCalls.push({ method: 'findOneAndUpdate', args })
    return {
      _id: args[0]._id,
      user: args[0].user,
      status: args[1].$set.status,
    }
  }
  JobApplication.findByIdAndUpdate = async (...args) => {
    queryCalls.push({ method: 'findByIdAndUpdate', args })
    return { _id: args[0]._id, user: args[0].user, status: args[1].status }
  }

  try {
    const req = {
      params: { id: '507f1f77bcf86cd799439011' },
      user: { _id: '507f1f77bcf86cd799439012' },
      body: { status: 'Interview' },
    }
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        this.body = body
        return this
      },
    }

    await updateApplication(req, res)

    assert.equal(queryCalls.length, 1)
    assert.equal(queryCalls[0].method, 'findOneAndUpdate')
    assert.deepEqual(queryCalls[0].args[0], {
      _id: req.params.id,
      user: req.user._id,
    })
    assert.equal(res.body.application.status, 'Interview')
  } finally {
    JobApplication.findOne = originalFindOne
    JobApplication.findOneAndUpdate = originalFindOneAndUpdate
    JobApplication.findByIdAndUpdate = originalFindByIdAndUpdate
  }
})

test('application creation always uses the authenticated owner', async () => {
  const originalCreate = JobApplication.create
  let createdData
  JobApplication.create = async (data) => {
    createdData = data
    return data
  }

  try {
    const req = {
      user: { _id: '507f1f77bcf86cd799439012' },
      body: {
        companyName: 'Acme',
        role: 'Engineer',
        location: 'Remote',
        user: 'attacker-supplied-owner',
      },
    }
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        this.body = body
        return this
      },
    }

    await createApplication(req, res)

    assert.equal(createdData.user, req.user._id)
    assert.equal(createdData.companyName, 'Acme')
    assert.equal('user' in res.body.application, true)
    assert.equal(res.statusCode, 201)
  } finally {
    JobApplication.create = originalCreate
  }
})

test('application reads and deletes both filter by application ID and owner', async () => {
  const originalFindOne = JobApplication.findOne
  const originalFindOneAndDelete = JobApplication.findOneAndDelete
  const queries = []
  JobApplication.findOne = async (filter) => {
    queries.push({ method: 'findOne', filter })
    return null
  }
  JobApplication.findOneAndDelete = async (filter) => {
    queries.push({ method: 'findOneAndDelete', filter })
    return null
  }

  try {
    const req = {
      params: { id: '507f1f77bcf86cd799439011' },
      user: { _id: '507f1f77bcf86cd799439012' },
    }
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        this.body = body
        return this
      },
      end() {
        return this
      },
    }
    await getApplication(req, res)
    assert.equal(res.statusCode, 404)
    assert.deepEqual(queries[0].filter, {
      _id: req.params.id,
      user: req.user._id,
    })

    await deleteApplication(req, res)
    assert.equal(res.statusCode, 404)
    assert.deepEqual(queries[1].filter, {
      _id: req.params.id,
      user: req.user._id,
    })
  } finally {
    JobApplication.findOne = originalFindOne
    JobApplication.findOneAndDelete = originalFindOneAndDelete
  }
})

test('application listing applies pagination and composes filters with owner scope', async () => {
  const originalFind = JobApplication.find
  const originalCountDocuments = JobApplication.countDocuments
  const calls = {}
  JobApplication.find = (filter) => {
    calls.filter = filter
    return {
      sort(value) {
        calls.sort = value
        return this
      },
      skip(value) {
        calls.skip = value
        return this
      },
      limit(value) {
        calls.limit = value
        return Promise.resolve([{ _id: 'application-id' }])
      },
    }
  }
  JobApplication.countDocuments = async (filter) => {
    calls.countFilter = filter
    return 32
  }

  try {
    const req = {
      query: { page: '2', limit: '10', search: 'Acme', status: 'Interview' },
      user: { _id: '507f1f77bcf86cd799439012' },
    }
    const res = {
      json(body) {
        this.body = body
        return this
      },
    }

    await listApplications(req, res)

    assert.equal(calls.skip, 10)
    assert.equal(calls.limit, 10)
    assert.deepEqual(calls.filter, {
      status: 'Interview',
      $or: [
        { companyName: { $regex: 'Acme', $options: 'i' } },
        { role: { $regex: 'Acme', $options: 'i' } },
      ],
      user: req.user._id,
    })
    assert.deepEqual(calls.countFilter, calls.filter)
    assert.deepEqual(res.body.pagination, {
      page: 2,
      limit: 10,
      total: 32,
      totalPages: 4,
    })
  } finally {
    JobApplication.find = originalFind
    JobApplication.countDocuments = originalCountDocuments
  }
})

test('activity note writes are scoped to the signed-in user', async () => {
  const originalFindOneAndUpdate = JobApplication.findOneAndUpdate
  let updateQuery
  JobApplication.findOneAndUpdate = async (filter, update) => {
    updateQuery = { filter, update }
    return {
      activity: [update.$push.activity],
    }
  }

  try {
    const req = {
      params: { id: '507f1f77bcf86cd799439011' },
      user: { _id: '507f1f77bcf86cd799439012' },
      body: { type: 'note_added', note: 'Recruiter called.' },
    }
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        this.body = body
        return this
      },
    }

    await addApplicationActivity(req, res)

    assert.deepEqual(updateQuery.filter, {
      _id: req.params.id,
      user: req.user._id,
    })
    assert.equal(updateQuery.update.$push.activity.note, 'Recruiter called.')
    assert.equal(res.statusCode, 201)
  } finally {
    JobApplication.findOneAndUpdate = originalFindOneAndUpdate
  }
})

test('upcoming activities refresh by status and only show relevant scheduled events', async () => {
  const originalFind = JobApplication.find
  let capturedFilter
  let selectedFields
  const now = new Date()
  const nearDate = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)
  JobApplication.find = (filter) => {
    capturedFilter = filter
    return {
      select(fields) {
        selectedFields = fields
        return this
      },
      sort() {
        return Promise.resolve([
          {
            _id: 'application-id',
            companyName: 'Acme',
            role: 'Engineer',
            status: 'Applied',
            interviewDate: nearDate,
            interviewDetails: 'Later interview',
            followUpDate: nearDate,
          },
        ])
      },
    }
  }

  try {
    const req = {
      query: { days: '7' },
      user: { _id: '507f1f77bcf86cd799439012' },
    }
    const res = {
      json(body) {
        this.body = body
        return this
      },
    }

    await getUpcomingActivities(req, res)

    assert.equal(capturedFilter.user, req.user._id)
    assert.equal(capturedFilter.$or.length, 2)
    assert.equal(capturedFilter.$or[0].status, 'Interview')
    assert.deepEqual(capturedFilter.$or[1].status, {
      $in: ['Applied', 'Interview'],
    })
    assert.equal(selectedFields.includes('status'), true)
    assert.deepEqual(
      res.body.activities.map(({ type }) => type),
      ['follow_up'],
    )
  } finally {
    JobApplication.find = originalFind
  }
})
