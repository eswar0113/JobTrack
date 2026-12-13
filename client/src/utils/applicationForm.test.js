import assert from 'node:assert/strict'
import test from 'node:test'
import {
  filterSavedApplicationSuggestions,
  formatApplicationDate,
  getSavedApplicationSuggestions,
  toApplicationPayload,
  toLocalDateTimeInput,
} from './applicationForm.js'

test('saved application suggestions are trimmed, deduplicated, and include the current value', () => {
  const suggestions = getSavedApplicationSuggestions(
    [' Acme ', 'ACME', 'Northstar', ''],
    'Current role',
  )

  assert.deepEqual(suggestions, ['Acme', 'Northstar', 'Current role'])
})

test('saved application recommendations match typed substrings case-insensitively', () => {
  const suggestions = filterSavedApplicationSuggestions(
    ['San Francisco', 'San Jose', 'Remote'],
    'SAN',
  )

  assert.deepEqual(suggestions, ['San Francisco', 'San Jose'])
})

test('application dates display in the selected timezone', () => {
  const applicationDate = new Date('2026-12-14T01:00:00.000Z')
  const localDate = formatApplicationDate(applicationDate, 'America/Los_Angeles')
  const utcDate = formatApplicationDate(applicationDate, 'UTC')

  assert.notEqual(localDate, utcDate)
})

test('optional interview and follow-up dates serialize as null when blank', () => {
  const payload = toApplicationPayload({
    companyName: 'Acme',
    interviewDate: '',
    followUpDate: '',
  })

  assert.equal(payload.companyName, 'Acme')
  assert.equal(payload.interviewDate, null)
  assert.equal(payload.followUpDate, null)
})

test('date-time input round-trips a scheduled date without changing its instant', () => {
  const scheduledAt = '2026-06-18T14:30:00.000Z'
  const localInput = toLocalDateTimeInput(scheduledAt)
  const payload = toApplicationPayload({
    applicationDate: localInput,
    interviewDate: localInput,
    followUpDate: localInput,
  })

  assert.equal(payload.applicationDate, scheduledAt)
  assert.equal(payload.interviewDate, scheduledAt)
  assert.equal(payload.followUpDate, scheduledAt)
})

test('invalid saved date-time values do not break form initialization', () => {
  assert.equal(toLocalDateTimeInput('not a date'), '')
})
