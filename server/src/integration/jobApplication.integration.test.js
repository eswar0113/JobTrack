import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'

const testMongoUri = process.env.TEST_MONGODB_URI

test(
  'HTTP sessions isolate application CRUD between two accounts',
  { skip: testMongoUri ? false : 'Set TEST_MONGODB_URI to a disposable database whose name contains "test".' },
  async () => {
    const databaseName = decodeURIComponent(new URL(testMongoUri).pathname.slice(1))
    assert.match(databaseName, /test/i, 'TEST_MONGODB_URI must name a dedicated test database')

    const previousEnvironment = {
      MONGODB_URI: process.env.MONGODB_URI,
      SESSION_SECRET: process.env.SESSION_SECRET,
      NODE_ENV: process.env.NODE_ENV,
      SESSION_COOKIE_SAME_SITE: process.env.SESSION_COOKIE_SAME_SITE,
      CLIENT_ORIGIN: process.env.CLIENT_ORIGIN,
    }
    process.env.MONGODB_URI = testMongoUri
    process.env.SESSION_SECRET = randomBytes(48).toString('hex')
    process.env.NODE_ENV = 'test'
    process.env.SESSION_COOKIE_SAME_SITE = 'lax'
    process.env.CLIENT_ORIGIN = 'http://localhost:5173'

    const mongoose = (await import('mongoose')).default
    let server
    const suffix = randomUUID()
    const emails = [`first-${suffix}@example.test`, `second-${suffix}@example.test`]

    try {
      await mongoose.connect(testMongoUri)
      const { default: app } = await import('../app.js')
      server = app.listen(0)
      await once(server, 'listening')
      const baseUrl = `http://127.0.0.1:${server.address().port}/api`

      async function request(path, { method = 'GET', body, cookie } = {}) {
        const response = await fetch(`${baseUrl}${path}`, {
          method,
          headers: {
            ...(body ? { 'content-type': 'application/json' } : {}),
            ...(cookie ? { cookie } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        })
        const data = response.status === 204 ? null : await response.json()
        return {
          response,
          data,
          cookie: response.headers.get('set-cookie')?.split(';', 1)[0],
        }
      }

      async function registerAndLogin(email) {
        const password = 'A-test-password-2026'
        const registration = await request('/auth/register', {
          method: 'POST',
          body: { email, password },
        })
        assert.equal(registration.response.status, 202)
        const login = await request('/auth/login', {
          method: 'POST',
          body: { email, password },
        })
        assert.equal(login.response.status, 200)
        assert.ok(login.cookie)
        return login.cookie
      }

      const firstCookie = await registerAndLogin(emails[0])
      const secondCookie = await registerAndLogin(emails[1])
      const firstCreated = await request('/applications', {
        method: 'POST',
        cookie: firstCookie,
        body: {
          companyName: 'First Account Co',
          role: 'Developer',
          location: 'Remote',
          applicationDate: '2026-06-01',
        },
      })
      const secondCreated = await request('/applications', {
        method: 'POST',
        cookie: secondCookie,
        body: {
          companyName: 'Second Account Co',
          role: 'Engineer',
          location: 'Remote',
          applicationDate: '2026-06-02',
        },
      })
      assert.equal(firstCreated.response.status, 201)
      assert.equal(secondCreated.response.status, 201)
      const firstId = firstCreated.data.application._id
      const secondId = secondCreated.data.application._id

      const firstList = await request('/applications', { cookie: firstCookie })
      assert.deepEqual(
        firstList.data.applications.map(({ _id }) => _id),
        [firstId],
      )

      for (const [method, body] of [
        ['GET', undefined],
        ['PATCH', { role: 'Unauthorized edit' }],
        ['DELETE', undefined],
      ]) {
        const attempt = await request(`/applications/${secondId}`, {
          method,
          cookie: firstCookie,
          body,
        })
        assert.equal(attempt.response.status, 404, `${method} must not expose another user's record`)
      }

      const ownRead = await request(`/applications/${secondId}`, { cookie: secondCookie })
      const ownUpdate = await request(`/applications/${secondId}`, {
        method: 'PATCH',
        cookie: secondCookie,
        body: { role: 'Senior Engineer' },
      })
      const ownDelete = await request(`/applications/${secondId}`, {
        method: 'DELETE',
        cookie: secondCookie,
      })
      assert.equal(ownRead.response.status, 200)
      assert.equal(ownUpdate.data.application.role, 'Senior Engineer')
      assert.equal(ownDelete.response.status, 204)
    } finally {
      if (server) {
        server.close()
        await once(server, 'close')
      }
      if (mongoose.connection.readyState) {
        const User = (await import('../models/User.js')).default
        const JobApplication = (await import('../models/JobApplication.js')).default
        const users = await User.find({ email: { $in: emails } }).select('_id')
        await JobApplication.deleteMany({ user: { $in: users.map(({ _id }) => _id) } })
        await User.deleteMany({ _id: { $in: users.map(({ _id }) => _id) } })
        await mongoose.disconnect()
      }
      if (previousEnvironment.MONGODB_URI === undefined) delete process.env.MONGODB_URI
      else process.env.MONGODB_URI = previousEnvironment.MONGODB_URI
      if (previousEnvironment.SESSION_SECRET === undefined) delete process.env.SESSION_SECRET
      else process.env.SESSION_SECRET = previousEnvironment.SESSION_SECRET
      if (previousEnvironment.NODE_ENV === undefined) delete process.env.NODE_ENV
      else process.env.NODE_ENV = previousEnvironment.NODE_ENV
      if (previousEnvironment.SESSION_COOKIE_SAME_SITE === undefined) delete process.env.SESSION_COOKIE_SAME_SITE
      else process.env.SESSION_COOKIE_SAME_SITE = previousEnvironment.SESSION_COOKIE_SAME_SITE
      if (previousEnvironment.CLIENT_ORIGIN === undefined) delete process.env.CLIENT_ORIGIN
      else process.env.CLIENT_ORIGIN = previousEnvironment.CLIENT_ORIGIN
    }
  },
)
