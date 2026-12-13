import assert from 'node:assert/strict'
import test from 'node:test'
import User from '../models/User.js'
import { requireAuth } from './requireAuth.js'

test('authentication middleware rejects requests without a session', async () => {
  const req = { session: {} }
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
  let continued = false

  await requireAuth(req, res, () => {
    continued = true
  })

  assert.equal(continued, false)
  assert.equal(res.statusCode, 401)
  assert.deepEqual(res.body, { message: 'Please sign in to continue.' })
})

test('authentication middleware rejects sessions for deleted accounts', async () => {
  const originalFindById = User.findById
  User.findById = async () => null
  const req = { session: { userId: '507f1f77bcf86cd799439011' } }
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

  try {
    await requireAuth(req, res, () => assert.fail('deleted account must not authenticate'))
    assert.equal(res.statusCode, 401)
  } finally {
    User.findById = originalFindById
  }
})
