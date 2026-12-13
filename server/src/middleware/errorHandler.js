export function notFound(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`)
  error.statusCode = 404
  next(error)
}

export function errorHandler(error, _req, res, _next) {
  const statusCode =
    error.statusCode ||
    (error.status >= 400 && error.status < 500 ? error.status : undefined) ||
    (error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 500)
  const message =
    statusCode >= 500
      ? 'Internal server error.'
      : error.name === 'ValidationError'
      ? Object.values(error.errors)
          .map(({ message: validationMessage }) => validationMessage)
          .join(' ')
      : error.message

  if (statusCode >= 500) {
    console.error(error)
  }

  res.status(statusCode).json({ message })
}
