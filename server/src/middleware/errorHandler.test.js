import assert from 'node:assert/strict'
import test from 'node:test'
import { errorHandler } from './errorHandler.js'

function createResponse() {
  return {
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
}

test('error handler does not expose internal server error messages', () => {
  const res = createResponse()
  const originalError = console.error
  console.error = () => {}

  try {
    errorHandler(new Error('Mongo connection string and credentials'), {}, res, () => {})

    assert.equal(res.statusCode, 500)
    assert.deepEqual(res.body, { message: 'Internal server error.' })
  } finally {
    console.error = originalError
  }
})

test('error handler retains useful client validation messages', () => {
  const res = createResponse()
  const error = new Error('Application ID is not valid.')
  error.statusCode = 400

  errorHandler(error, {}, res, () => {})

  assert.equal(res.statusCode, 400)
  assert.deepEqual(res.body, { message: 'Application ID is not valid.' })
})
