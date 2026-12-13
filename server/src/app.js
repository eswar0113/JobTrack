import cors from 'cors'
import express from 'express'
import { createSessionMiddleware } from './config/session.js'
import {
  csrfProtection,
  getAllowedOrigin,
} from './middleware/csrfProtection.js'
import applicationRoutes from './routes/applicationRoutes.js'
import authRoutes from './routes/authRoutes.js'
import profileRoutes from './routes/profileRoutes.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'

const app = express()

app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false)
app.use(
  cors({
    origin: getAllowedOrigin(),
    credentials: true,
  }),
)
app.use(csrfProtection)
app.use(express.json({ limit: '20kb' }))
app.use(createSessionMiddleware())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})
app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/applications', applicationRoutes)
app.use(notFound)
app.use(errorHandler)

export default app
