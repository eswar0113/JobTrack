import MongoStore from 'connect-mongo'
import session from 'express-session'

const sessionMaxAge = 7 * 24 * 60 * 60 * 1000

export const sessionCookieName = 'jobtrack.sid'
export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
}

export function createSessionMiddleware() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters.')
  }
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to store login sessions.')
  }

  return session({
    name: sessionCookieName,
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: 'sessions',
      ttl: sessionMaxAge / 1000,
    }),
    cookie: { ...sessionCookieOptions, maxAge: sessionMaxAge },
  })
}
