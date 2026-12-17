import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import errorHandler from './middleware/errorHandler.js'
import notFound from './middleware/notFound.js'
import apiRateLimit from './middleware/rateLimit.js'
import rejectOperatorKeys from './middleware/rejectOperatorKeys.js'
import requestLogger from './middleware/requestLogger.js'
import apiRouter from './routes/index.js'

/**
 * Builds the Express app. Tests pass options, such as a small rate limit; the server uses the
 * defaults.
 */
export function createApp({ rateLimit } = {}) {
  const app = express()

  // Behind a hosting proxy, TRUST_PROXY is the number of proxies in front of the app, so
  // req.ip (and the rate limit) sees the visitor's address.
  const proxyHops = Number(process.env.TRUST_PROXY)
  if (Number.isInteger(proxyHops) && proxyHops > 0) app.set('trust proxy', proxyHops)

  app.use(requestLogger)
  app.use(helmet())
  app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
  app.use(express.json({ limit: '1mb' }))
  app.use(rejectOperatorKeys)

  app.use('/api/v1', apiRateLimit(rateLimit))
  app.use('/api', apiRouter)

  app.use(notFound)
  app.use(errorHandler)

  return app
}

export default createApp()
