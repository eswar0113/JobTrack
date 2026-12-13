const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

export function getAllowedOrigin() {
  const configuredOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173'

  try {
    return new URL(configuredOrigin).origin
  } catch {
    throw new Error('CLIENT_ORIGIN must be a valid absolute URL.')
  }
}

export function csrfProtection(req, res, next) {
  if (safeMethods.has(req.method)) return next()

  const allowedOrigin = getAllowedOrigin()
  const requestOrigin = req.get('origin')
  const fetchSite = req.get('sec-fetch-site')

  if (
    (requestOrigin && requestOrigin !== allowedOrigin) ||
    (!requestOrigin && fetchSite === 'cross-site')
  ) {
    return res.status(403).json({ message: 'Request origin is not allowed.' })
  }

  return next()
}
