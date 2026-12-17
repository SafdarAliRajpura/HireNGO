import { toNodeHandler } from 'better-auth/node'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { AUTH_BASE_PATH } from './auth/auth.js'
import errorHandler from './middleware/errorHandler.js'
import notFound from './middleware/notFound.js'
import apiRateLimit from './middleware/rateLimit.js'
import rejectOperatorKeys from './middleware/rejectOperatorKeys.js'
import requestLogger from './middleware/requestLogger.js'
import apiRouter from './routes/index.js'

/**
 * Builds the Express app. auth is the sign-in service from createAuth(); without it the
 * sign-in endpoints answer 404 and signed-in routes 503. Tests can also pass a small rate limit.
 */
export function createApp({ auth, rateLimit } = {}) {
  const app = express()
  app.locals.auth = auth

  // Behind a hosting proxy, TRUST_PROXY is the number of proxies in front of the app, so
  // req.ip (and the rate limit) sees the visitor's address.
  const proxyHops = Number(process.env.TRUST_PROXY)
  if (Number.isInteger(proxyHops) && proxyHops > 0) app.set('trust proxy', proxyHops)

  app.use(requestLogger)
  app.use(helmet())
  app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
  app.use('/api/v1', apiRateLimit(rateLimit))

  // The sign-in service reads its own request bodies, so it comes before express.json().
  if (auth) app.all(`${AUTH_BASE_PATH}/*splat`, toNodeHandler(auth))

  app.use(express.json({ limit: '1mb' }))
  app.use(rejectOperatorKeys)
  app.use('/api', apiRouter)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
