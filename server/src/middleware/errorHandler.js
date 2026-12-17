import mongoose from 'mongoose'
import { z } from 'zod'
import { reportError } from '../config/monitoring.js'
import { codeForStatus } from '../utils/httpError.js'
import { fieldErrors, validationError } from '../utils/validation.js'

const GENERIC_MESSAGE = 'Something went wrong on our side. Please try again.'

// Errors from express.json(), recognised by their type.
const BODY_ERRORS = {
  'entity.parse.failed': { status: 400, message: 'The request body is not valid JSON.' },
  'entity.too.large': { status: 413, message: 'The request body is too large.' },
  'encoding.unsupported': { status: 415, message: 'The request body uses an unsupported encoding.' },
  'charset.unsupported': { status: 415, message: 'The request body uses an unsupported character set.' },
}

/** Turns any thrown error into { status, code, message, fields }. */
function describe(err) {
  if (err?.isHttpError) {
    return { status: err.status, code: err.code, message: err.message, fields: err.fields }
  }
  if (err instanceof z.ZodError) return describe(validationError(fieldErrors(err)))
  if (err instanceof mongoose.Error.ValidationError) {
    const fields = Object.fromEntries(Object.entries(err.errors).map(([path, error]) => [path, error.message]))
    return describe(validationError(fields))
  }
  if (err instanceof mongoose.Error.CastError) {
    return { status: 400, code: 'BAD_REQUEST', message: `${err.path} has an invalid value.` }
  }
  if (err?.code === 11000) {
    return { status: 409, code: 'CONFLICT', message: 'That already exists.' }
  }
  const bodyError = BODY_ERRORS[err?.type]
  if (bodyError) return { ...bodyError, code: codeForStatus(bodyError.status) }

  // Other libraries mark safe client errors with a 4xx status and expose: true.
  const status = err?.status ?? err?.statusCode
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return {
      status,
      code: codeForStatus(status),
      message: err.expose ? err.message : 'The request could not be handled.',
    }
  }
  return { status: 500, code: 'INTERNAL', message: GENERIC_MESSAGE }
}

/**
 * Sends every error as { message, code, fields? }. Server errors are reported to Sentry and also
 * carry the request id, so a report can be matched to the log line and the error in Sentry; outside production they include the real message and
 * stack. Express treats middleware with four parameters as an error handler, so `next` stays.
 */
export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  const { status, code, message, fields } = describe(err)
  const body = { message, code }
  if (fields) body.fields = fields

  if (status >= 500) {
    res.err = err // pino-http logs it with the response line
    reportError(err, req)
    body.requestId = req.id
    if (process.env.NODE_ENV !== 'production') {
      body.message = err?.message || message
      body.stack = err?.stack
    }
  }

  res.status(status).json(body)
}
