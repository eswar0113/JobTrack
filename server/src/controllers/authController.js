import User from '../models/User.js'
import { sessionCookieName, sessionCookieOptions } from '../config/session.js'
import { hashPassword, isValidPassword, verifyPassword } from '../utils/password.js'
import { toPublicUser } from '../utils/userResponse.js'

function isRequestBody(body) {
  return Boolean(body && typeof body === 'object' && !Array.isArray(body))
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()))
  })
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()))
  })
}

async function startSession(req, user) {
  await regenerateSession(req)
  req.session.userId = user._id.toString()
  await saveSession(req)
}

export async function register(req, res) {
  if (!isRequestBody(req.body)) {
    return res.status(400).json({ message: 'Request body must be a JSON object.' })
  }

  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = req.body.password
  if (!email || !isValidPassword(password)) {
    return res.status(400).json({
      message: 'Enter a valid email and a password between 10 and 72 bytes.',
    })
  }

  try {
    await User.create({
      email,
      passwordHash: await hashPassword(password),
    })
    return res.status(202).json({
      message: 'If this email was available, your account is ready. Sign in to continue.',
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(202).json({
        message: 'If this email was available, your account is ready. Sign in to continue.',
      })
    }
    throw error
  }
}

export async function login(req, res) {
  if (!isRequestBody(req.body)) {
    return res.status(400).json({ message: 'Request body must be a JSON object.' })
  }

  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = req.body.password
  const user = email ? await User.findOne({ email }).select('+passwordHash') : null
  const validPassword =
    user && isValidPassword(password)
      ? await verifyPassword(password, user.passwordHash)
      : false

  if (!validPassword) {
    return res.status(401).json({ message: 'Email or password is incorrect.' })
  }

  await startSession(req, user)
  return res.json({ user: toPublicUser(user) })
}

export async function logout(req, res, next) {
  if (!req.session) {
    res.clearCookie(sessionCookieName, sessionCookieOptions)
    return res.status(204).end()
  }

  req.session.destroy((error) => {
    if (error) return next(error)
    res.clearCookie(sessionCookieName, sessionCookieOptions)
    return res.status(204).end()
  })
}

export function getCurrentUser(req, res) {
  res.json({ user: toPublicUser(req.user) })
}
