import { createHmac } from 'node:crypto'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'

const windowMs = 15 * 60 * 1000

export const authIpRateLimit = rateLimit({
  windowMs,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Try again later.' },
})

export const accountLoginRateLimit = rateLimit({
  windowMs,
  limit: 10,
  keyGenerator(req) {
    const email = typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : ''
    if (!email) return ipKeyGenerator(req.ip)
    return createHmac('sha256', process.env.SESSION_SECRET)
      .update(email)
      .digest('hex')
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts for this account. Try again later.' },
})
