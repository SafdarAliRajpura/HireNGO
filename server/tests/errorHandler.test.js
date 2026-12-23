import mongoose from 'mongoose'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import errorHandler from '../src/middleware/errorHandler.js'
import Opportunity from '../src/models/Opportunity.js'
import httpError from '../src/utils/httpError.js'

/** Runs the handler with a stand-in response and returns what it sent. */
function handle(err, { headersSent = false } = {}) {
  const res = {
    headersSent,
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
  const next = vi.fn()
  errorHandler(err, { id: 'req-1' }, res, next)
  return { res, next }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('errorHandler', () => {
  it('sends an httpError as it is', () => {
    const { res } = handle(httpError(409, 'You have already applied.', { code: 'ALREADY_APPLIED' }))
    expect(res.statusCode).toBe(409)
    expect(res.body).toEqual({ message: 'You have already applied.', code: 'ALREADY_APPLIED' })
  })

  it('gives an httpError the default code for its status', () => {
    expect(handle(httpError(403, 'No.')).res.body.code).toBe('FORBIDDEN')
    expect(handle(httpError(401, 'Sign in.')).res.body.code).toBe('UNAUTHENTICATED')
  })

  it('includes field messages', () => {
    const fields = { title: 'Add a title.' }
    const { res } = handle(httpError(400, 'Add a title.', { code: 'VALIDATION_FAILED', fields }))
    expect(res.body.fields).toEqual(fields)
  })

  it('turns a ZodError into VALIDATION_FAILED', () => {
    const { error } = z.strictObject({ name: z.string({ error: 'Add a name.' }) }).safeParse({ extra: 1 })
    const { res } = handle(error)
    expect(res.statusCode).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields).toEqual({ name: 'Add a name.', extra: 'Unknown field "extra".' })
  })

  it('turns a Mongoose validation error into field messages', async () => {
    const error = await new Opportunity({ type: 'job', mode: 'on-site', status: 'open' }).validate().catch((err) => err)
    const { res } = handle(error)
    expect(res.statusCode).toBe(400)
    expect(res.body.code).toBe('VALIDATION_FAILED')
    expect(res.body.fields).toMatchObject({
      title: expect.any(String),
      pay: 'A paid role needs pay.',
      'location.city': 'On-site and hybrid roles need a city.',
    })
  })

  it('turns a bad id into 400', () => {
    const { res } = handle(new mongoose.Error.CastError('ObjectId', 'nope', '_id'))
    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({ message: '_id has an invalid value.', code: 'BAD_REQUEST' })
  })

  it('turns a duplicate key into 409 CONFLICT', () => {
    const { res } = handle(Object.assign(new Error('E11000 duplicate key'), { code: 11000 }))
    expect(res.statusCode).toBe(409)
    expect(res.body.code).toBe('CONFLICT')
  })

  it('keeps the message of an exposed 4xx error from another library', () => {
    const { res } = handle(Object.assign(new Error('Range not satisfiable'), { status: 416, expose: true }))
    expect(res.statusCode).toBe(416)
    expect(res.body.message).toBe('Range not satisfiable')
  })

  it('hides the message of an unexposed 4xx error', () => {
    const { res } = handle(Object.assign(new Error('internal detail'), { status: 400 }))
    expect(res.body.message).toBe('The request could not be handled.')
  })

  it('shows the real message and stack of a server error outside production', () => {
    const error = new Error('Database exploded')
    const { res } = handle(error)
    expect(res.statusCode).toBe(500)
    expect(res.body).toMatchObject({ message: 'Database exploded', code: 'INTERNAL', requestId: 'req-1' })
    expect(res.body.stack).toContain('Database exploded')
    expect(res.err).toBe(error)
  })

  it('hides server error details in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const { res } = handle(new Error('Database exploded'))
    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({
      message: 'Something went wrong on our side. Please try again.',
      code: 'INTERNAL',
      requestId: 'req-1',
    })
  })

  it('leaves a response that has already started to Express', () => {
    const error = new Error('late')
    const { res, next } = handle(error, { headersSent: true })
    expect(next).toHaveBeenCalledWith(error)
    expect(res.body).toBeUndefined()
  })
})
