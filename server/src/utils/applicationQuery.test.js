import assert from 'node:assert/strict'
import test from 'node:test'
import JobApplication from '../models/JobApplication.js'
import {
  buildApplicationFilter,
  buildOwnedApplicationFilter,
  makeMonthlyApplicationCounts,
  parseActivityDays,
  parsePagination,
} from './applicationQuery.js'

test('application schema requires company, role, and location', async () => {
  const application = new JobApplication({ user: '507f1f77bcf86cd799439011' })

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
    user: '507f1f77bcf86cd799439011',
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
    user: '507f1f77bcf86cd799439011',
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

test('application schema accepts supported source and safe job URLs', async () => {
  const application = new JobApplication({
    user: '507f1f77bcf86cd799439011',
    companyName: 'Acme',
    role: 'Engineer',
    location: 'Remote',
    source: 'LinkedIn',
    jobUrl: 'https://example.com/jobs/123',
    interviewDate: '2026-12-20T14:00:00.000Z',
    interviewDetails: 'Technical round',
    followUpDate: '2026-12-22T14:00:00.000Z',
    activity: [{ type: 'created' }],
  })

  await application.validate()
  assert.equal(application.source, 'LinkedIn')
  assert.equal(application.activity.length, 1)
})

test('application schema rejects unsupported sources and non-web URLs', async () => {
  const application = new JobApplication({
    user: '507f1f77bcf86cd799439011',
    companyName: 'Acme',
    role: 'Engineer',
    location: 'Remote',
    source: 'Unknown Board',
    jobUrl: 'javascript:alert(1)',
  })

  await assert.rejects(application.validate(), (error) => {
    assert.ok(error.errors.source)
    assert.ok(error.errors.jobUrl)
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

test('owned application filter always scopes results to the authenticated user', () => {
  assert.deepEqual(
    buildOwnedApplicationFilter({
      search: 'Acme',
      status: 'Interview',
      userId: 'owner-id',
    }),
    {
      status: 'Interview',
      $or: [
        { companyName: { $regex: 'Acme', $options: 'i' } },
        { role: { $regex: 'Acme', $options: 'i' } },
      ],
      user: 'owner-id',
    },
  )
})

test('pagination applies defaults and bounded page sizes', () => {
  assert.deepEqual(parsePagination({}), { page: 1, limit: 10, skip: 0 })
  assert.deepEqual(parsePagination({ page: '3', limit: '25' }), {
    page: 3,
    limit: 25,
    skip: 50,
  })
  assert.throws(() => parsePagination({ page: '0' }), { statusCode: 400 })
  assert.throws(() => parsePagination({ limit: '101' }), { statusCode: 400 })
})

test('search length and upcoming activity windows are bounded', () => {
  assert.throws(
    () => buildApplicationFilter({ search: 'x'.repeat(101) }),
    { statusCode: 400 },
  )
  assert.equal(parseActivityDays(undefined), 30)
  assert.equal(parseActivityDays('90'), 90)
  assert.throws(() => parseActivityDays('91'), { statusCode: 400 })
})

test('monthly application counts fill the trailing twelve-month window', () => {
  const counts = makeMonthlyApplicationCounts(
    [{ _id: '2026-01', count: 4 }, { _id: '2025-12', count: 2 }],
    new Date('2026-01-15T12:00:00Z'),
  )

  assert.equal(counts.length, 12)
  assert.deepEqual(counts[0], { month: '2025-02', count: 0 })
  assert.deepEqual(counts[10], { month: '2025-12', count: 2 })
  assert.deepEqual(counts[11], { month: '2026-01', count: 4 })
})
