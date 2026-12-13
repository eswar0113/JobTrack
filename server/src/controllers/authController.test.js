import assert from 'node:assert/strict'
import test from 'node:test'
import User from '../models/User.js'
import {
  getCurrentUser,
  login,
  logout,
  register,
} from './authController.js'
import { hashPassword } from '../utils/password.js'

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
    clearCookie(name, options) {
      this.clearedCookie = { name, options }
      return this
    },
    end() {
      this.ended = true
      return this
    },
  }
}

function createSession() {
  return {
    regenerate(callback) {
      callback()
    },
    save(callback) {
      callback()
    },
    destroy(callback) {
      callback()
    },
  }
}

test('registration responds identically for new and existing email addresses', async () => {
  const originalCreate = User.create
  const responses = []
  const req = {
    body: { email: 'person@example.com', password: 'a-long-test-password' },
  }

  try {
    User.create = async (data) => ({
      _id: '507f1f77bcf86cd799439011',
      ...data,
      name: '',
      phone: '',
      location: '',
      currentRole: '',
      targetRoles: [],
    })
    const newAccountResponse = createResponse()
    await register(req, newAccountResponse)
    responses.push(newAccountResponse)

    User.create = async () => {
      const error = new Error('Duplicate key')
      error.code = 11000
      throw error
    }
    const existingAccountResponse = createResponse()
    await register(req, existingAccountResponse)
    responses.push(existingAccountResponse)

    assert.equal(responses[0].statusCode, 202)
    assert.equal(responses[1].statusCode, 202)
    assert.deepEqual(responses[0].body, responses[1].body)
    assert.equal('user' in responses[0].body, false)
  } finally {
    User.create = originalCreate
  }
})

test('login regenerates and saves a session after valid credentials', async () => {
  const originalFindOne = User.findOne
  const user = {
    _id: { toString: () => '507f1f77bcf86cd799439011' },
    email: 'person@example.com',
    name: 'Job Seeker',
    phone: '555-0100',
    location: 'Remote',
    currentRole: 'Developer',
    targetRoles: ['Intern'],
    linkedInUrl: '',
    portfolioUrl: '',
    passwordHash: await hashPassword('a-long-test-password'),
  }
  User.findOne = () => ({
    select: async () => user,
  })

  try {
    const req = {
      body: { email: ' PERSON@example.com ', password: 'a-long-test-password' },
      session: createSession(),
    }
    const res = createResponse()
    await login(req, res)

    assert.equal(req.session.userId, user._id.toString())
    assert.equal(res.statusCode, 200)
    assert.equal(res.body.user.email, user.email)
    assert.equal('passwordHash' in res.body.user, false)
  } finally {
    User.findOne = originalFindOne
  }
})

test('login rejects invalid credentials without creating a session', async () => {
  const originalFindOne = User.findOne
  User.findOne = () => ({ select: async () => null })

  try {
    const req = {
      body: { email: 'missing@example.com', password: 'a-long-test-password' },
      session: {
        regenerate() {
          assert.fail('invalid credentials must not create a session')
        },
      },
    }
    const res = createResponse()
    await login(req, res)

    assert.equal(res.statusCode, 401)
    assert.deepEqual(res.body, { message: 'Email or password is incorrect.' })
  } finally {
    User.findOne = originalFindOne
  }
})

test('logout destroys the session and expires the session cookie', async () => {
  const req = { session: createSession() }
  const res = createResponse()
  await logout(req, res, (error) => assert.ifError(error))

  assert.equal(res.ended, true)
  assert.equal(res.clearedCookie.name, 'jobtrack.sid')
  assert.equal(res.clearedCookie.options.httpOnly, true)
})

test('current-user response serializes only public profile fields', () => {
  const req = {
    user: {
      _id: { toString: () => '507f1f77bcf86cd799439011' },
      email: 'person@example.com',
      name: 'Job Seeker',
      phone: '',
      location: '',
      currentRole: '',
      targetRoles: [],
      linkedInUrl: '',
      portfolioUrl: '',
      passwordHash: 'secret',
    },
  }
  const res = createResponse()
  getCurrentUser(req, res)

  assert.equal(res.body.user.profileComplete, false)
  assert.equal('passwordHash' in res.body.user, false)
})
