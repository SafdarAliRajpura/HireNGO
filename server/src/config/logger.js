import pino from 'pino'

const env = process.env.NODE_ENV
const level = process.env.LOG_LEVEL || (env === 'test' ? 'silent' : 'info')

/** "GET /api/v1/opportunities 200 in 42ms" for request lines; other lines keep their message. */
function devLine(log, messageKey) {
  if (!log.req) return log[messageKey]
  return `${log.req.method} ${log.req.url} ${log.res?.statusCode ?? ''} in ${log.responseTime ?? '?'}ms`
}

// In development, logs are printed as short readable lines (pino-pretty is a dev dependency).
// Everywhere else they are one JSON object per line, ready for a log service.
const stream =
  env === 'development'
    ? (await import('pino-pretty')).default({
        colorize: true,
        sync: true,
        translateTime: 'SYS:HH:MM:ss',
        ignore: 'pid,hostname,req,res,responseTime',
        messageFormat: devLine,
      })
    : undefined

export const logger = pino(
  {
    level,
    // Never write session cookies or tokens to the logs.
    redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
  },
  stream,
)
