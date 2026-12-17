import { randomUUID } from 'node:crypto'
import { pinoHttp } from 'pino-http'
import { logger } from '../config/logger.js'

// An id from the hosting proxy is kept if it looks safe; otherwise each request gets a new one.
const INCOMING_ID = /^[\w-]{8,64}$/

/**
 * Gives every request an id (req.id, echoed in the X-Request-Id header) and logs one line per
 * response with its status and timing. Errors are logged by the error handler setting res.err.
 */
export default pinoHttp({
  logger,
  genReqId(req, res) {
    const incoming = req.headers['x-request-id']
    const id = typeof incoming === 'string' && INCOMING_ID.test(incoming) ? incoming : randomUUID()
    res.setHeader('X-Request-Id', id)
    return id
  },
  // Health checks and the app's own files would drown out the API's lines.
  autoLogging: { ignore: (req) => req.url === '/api/health' || req.url.startsWith('/assets/') },
  customLogLevel(req, res, err) {
    if (err || res.statusCode >= 500) return 'error'
    if (res.statusCode >= 400) return 'warn'
    return 'info'
  },
  serializers: {
    req: (req) => ({ id: req.id, method: req.method, url: req.url }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
})
