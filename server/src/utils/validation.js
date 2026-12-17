import httpError from './httpError.js'

/** { "pay.min": "message" } from a ZodError, keeping the first message for each field. */
export function fieldErrors(zodError) {
  const fields = {}
  for (const issue of zodError.issues) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) fields[[...issue.path, key].join('.')] ??= `Unknown field "${key}".`
      continue
    }
    const key = issue.path.length > 0 ? issue.path.join('.') : '_'
    fields[key] ??= issue.message
  }
  return fields
}

/** A 400 VALIDATION_FAILED error. With one problem, its message becomes the main message. */
export function validationError(fields) {
  const messages = Object.values(fields)
  const message = messages.length === 1 ? messages[0] : 'Some details need fixing.'
  return httpError(400, message, { code: 'VALIDATION_FAILED', fields })
}
