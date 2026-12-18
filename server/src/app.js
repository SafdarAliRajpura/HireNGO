import { toNodeHandler } from 'better-auth/node'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { AUTH_BASE_PATH } from './auth/auth.js'
import { appUrl } from './config/appUrl.js'
import { contentSecurityPolicy } from './config/contentSecurityPolicy.js'
import errorHandler from './middleware/errorHandler.js'
import forwardClientIp from './middleware/forwardClientIp.js'
import notFound from './middleware/notFound.js'
import apiRateLimit from './middleware/rateLimit.js'
import rejectOperatorKeys from './middleware/rejectOperatorKeys.js'
import requestLogger from './middleware/requestLogger.js'
import sameOrigin from './middleware/sameOrigin.js'
import { serveClient } from './middleware/serveClient.js'
import { storageOrigin } from './services/storage.js'
import apiRouter from './routes/index.js'

/**
 * Builds the Express app. auth is the sign-in service from createAuth(); without it the
 * sign-in endpoints answer 404 and signed-in routes 503. client is the React build from
 * readClientBuild(), served in production next to the API. Tests can also pass a small rate limit.
 */
export function createApp({ auth, client, rateLimit } = {}) {
  const app = express()
  app.locals.auth = auth
  const siteUrl = appUrl()

  // Behind a hosting proxy, TRUST_PROXY is the number of proxies in front of the app, so
  // req.ip (and the rate limit) sees the visitor's address.
  const proxyHops = Number(process.env.TRUST_PROXY)
  if (Number.isInteger(proxyHops) && proxyHops > 0) app.set('trust proxy', proxyHops)

  app.use(requestLogger)
  app.use(
    helmet({
      contentSecurityPolicy: contentSecurityPolicy({
        indexHtml: client?.indexHtml,
        // The browser reports errors to the Sentry project the client was built with.
        clientDsn: process.env.VITE_SENTRY_DSN,
        storage: storageOrigin(),
        appUrl: siteUrl,
      }),
    }),
  )
  app.use(cors({ origin: siteUrl }))
  app.use('/api/v1', apiRateLimit(rateLimit))

  // The sign-in service reads its own request bodies, so it comes before express.json().
  if (auth) app.all(`${AUTH_BASE_PATH}/*splat`, forwardClientIp, toNodeHandler(auth))

  // Our own routes refuse changes from other sites before reading the body.
  app.use('/api', sameOrigin(siteUrl))
  app.use(express.json({ limit: '1mb' }))
  app.use(rejectOperatorKeys)
  app.use('/api', apiRouter)

  if (client) app.use(serveClient(client))

  app.use(notFound)
  app.use(errorHandler)

  return app
}
