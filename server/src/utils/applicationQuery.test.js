import assert from 'node:assert/strict'
import test from 'node:test'
import JobApplication from '../models/JobApplication.js'
import { buildApplicationFilter } from './applicationQuery.js'

test('application schema requires company, role, and location', async () => {
  const application = new JobApplication({})

  await assert.rejects(application.validate(), (error) => {
    assert.ok(error)
    assert.deepEqual(
      Object.keys(error.errors).sort(),
      ['companyName', 'location', 'role'],
    )
    return true
  })
})

test('application schema defaults status and notes', async () => {
  const application = new JobApplication({
    companyName: 'Acme',
    role: 'Engineer',
    location: 'Remote',
  })

  assert.equal(application.status, 'Applied')
  assert.equal(application.notes, '')
  await application.validate()
})

test('application schema rejects unsupported statuses', async () => {
  const application = new JobApplication({
    companyName: 'Acme',
    role: 'Engineer',
    location: 'Remote',
    status: 'Pending',
  })

  await assert.rejects(application.validate(), (error) => {
    assert.match(error.errors.status.message, /Status must be/)
    return true
  })
})

test('search filters company and role while escaping regex input', () => {
  assert.deepEqual(buildApplicationFilter({ search: 'A.*' }), {
    $or: [
      { companyName: { $regex: 'A\\.\\*', $options: 'i' } },
      { role: { $regex: 'A\\.\\*', $options: 'i' } },
    ],
  })
})

test('status filter rejects unsupported values', () => {
  assert.throws(
    () => buildApplicationFilter({ status: 'Pending' }),
    { statusCode: 400 },
  )
})
