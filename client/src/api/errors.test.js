import assert from 'node:assert/strict'
import test from 'node:test'
import { getApiErrorMessage, isUnauthorized } from './errors.js'

test('API errors prefer a server message and provide a connection fallback', () => {
  assert.equal(
    getApiErrorMessage({ response: { data: { message: 'Invalid application.' } } }),
    'Invalid application.',
  )
  assert.match(getApiErrorMessage(new Error('network error')), /API server is running/)
})

test('unauthorized detection only matches HTTP 401 responses', () => {
  assert.equal(isUnauthorized({ response: { status: 401 } }), true)
  assert.equal(isUnauthorized({ response: { status: 403 } }), false)
  assert.equal(isUnauthorized(new Error('network error')), false)
})
