import assert from 'node:assert/strict'
import test from 'node:test'
import User from '../models/User.js'
import { hashPassword, isValidPassword, verifyPassword } from './password.js'
import { isProfileComplete, toPublicUser } from './userResponse.js'

test('password policy accepts long passwords and rejects short or oversized values', () => {
  assert.equal(isValidPassword('correct horse battery'), true)
  assert.equal(isValidPassword('short'), false)
  assert.equal(isValidPassword('a'.repeat(73)), false)
})

test('password hashes verify without exposing the original password', async () => {
  const password = 'correct horse battery'
  const passwordHash = await hashPassword(password)

  assert.notEqual(passwordHash, password)
  assert.equal(await verifyPassword(password, passwordHash), true)
  assert.equal(await verifyPassword('wrong password', passwordHash), false)
})

test('user model normalizes email and never selects password hashes by default', () => {
  const user = new User({
    email: '  PERSON@EXAMPLE.COM ',
    passwordHash: 'stored-hash',
  })

  assert.equal(user.email, 'person@example.com')
  assert.equal(User.schema.path('passwordHash').options.select, false)
})

test('public user response excludes password hashes and reports profile completion', () => {
  const user = new User({
    email: 'person@example.com',
    passwordHash: 'sensitive-hash',
    name: 'Job Seeker',
    phone: '555-0100',
    location: 'Remote',
    currentRole: 'Designer',
    targetRoles: ['Product Designer'],
  })

  assert.equal(isProfileComplete(user), true)
  const publicUser = toPublicUser(user)
  assert.equal(publicUser.profileComplete, true)
  assert.equal('passwordHash' in publicUser, false)
})

test('user model validates email and HTTPS profile URLs', async () => {
  const user = new User({
    email: 'not-an-email',
    passwordHash: 'hash',
    linkedInUrl: 'javascript:alert(1)',
    portfolioUrl: 'not-a-url',
  })

  await assert.rejects(user.validate(), (error) => {
    assert.ok(error.errors.email)
    assert.ok(error.errors.linkedInUrl)
    assert.ok(error.errors.portfolioUrl)
    return true
  })
})

test('empty optional profile links are valid', async () => {
  const user = new User({
    email: 'person@example.com',
    passwordHash: 'hash',
  })

  await user.validate()
})
