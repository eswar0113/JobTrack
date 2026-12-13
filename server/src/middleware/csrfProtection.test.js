import assert from 'node:assert/strict'
import test from 'node:test'
import { csrfProtection } from './csrfProtection.js'

function response() {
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

test('CSRF protection rejects state-changing requests from another origin', () => {
  const req = {
    method: 'POST',
    get(name) {
      return name === 'origin' ? 'https://attacker.example' : undefined
    },
  }
  const res = response()
  let continued = false

  csrfProtection(req, res, () => {
    continued = true
  })

  assert.equal(continued, false)
  assert.equal(res.statusCode, 403)
  assert.deepEqual(res.body, { message: 'Request origin is not allowed.' })
})

test('CSRF protection accepts the configured frontend origin for cross-site requests', () => {
  const originalOrigin = process.env.CLIENT_ORIGIN
  process.env.CLIENT_ORIGIN = 'http://localhost:5173'

  try {
    const req = {
      method: 'PATCH',
      get(name) {
        if (name === 'origin') return 'http://localhost:5173'
        if (name === 'sec-fetch-site') return 'cross-site'
        return undefined
      },
    }
    let continued = false
    csrfProtection(req, response(), () => {
      continued = true
    })

    assert.equal(continued, true)
  } finally {
    if (originalOrigin === undefined) delete process.env.CLIENT_ORIGIN
    else process.env.CLIENT_ORIGIN = originalOrigin
  }
})

test('CSRF protection rejects cross-site fetch metadata', () => {
  const req = {
    method: 'DELETE',
    get(name) {
      if (name === 'origin') return undefined
      if (name === 'sec-fetch-site') return 'cross-site'
      return undefined
    },
  }
  const res = response()

  csrfProtection(req, res, () => assert.fail('cross-site request must be rejected'))

  assert.equal(res.statusCode, 403)
})

test('CSRF protection does not block safe requests', () => {
  const req = {
    method: 'GET',
    get: () => 'https://attacker.example',
  }
  let continued = false

  csrfProtection(req, response(), () => {
    continued = true
  })

  assert.equal(continued, true)
})
