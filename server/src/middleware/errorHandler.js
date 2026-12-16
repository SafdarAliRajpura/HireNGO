// Express treats middleware with four parameters as an error handler, so `next` must stay
// in the signature even when it is only used for the headers-already-sent case.
export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500
  if (status >= 500) console.error(err)

  const body = { message: err.message || 'Internal Server Error' }
  if (process.env.NODE_ENV !== 'production') body.stack = err.stack

  res.status(status).json(body)
}
