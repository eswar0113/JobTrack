import bcrypt from 'bcryptjs'

const saltRounds = 12

export function isValidPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 10 &&
    Buffer.byteLength(password, 'utf8') <= 72
  )
}

export function hashPassword(password) {
  return bcrypt.hash(password, saltRounds)
}

export function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash)
}
