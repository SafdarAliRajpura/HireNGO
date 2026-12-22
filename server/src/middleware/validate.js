import { fieldErrors, validationError } from '../utils/validation.js'

const PARTS = ['params', 'query', 'body']

/**
 * Checks req.params, req.query and req.body against Zod schemas and puts the parsed values on
 * req.valid (Express 5 makes req.query read-only). Any failure becomes one 400 VALIDATION_FAILED
 * error listing every field that needs fixing.
 *
 *   router.get('/opportunities', validate({ query: listOpportunitiesQuery }), listOpportunities)
 */
export default function validate(schemas) {
  return function validateRequest(req, res, next) {
    const valid = {}
    const fields = {}
    for (const part of PARTS) {
      if (!schemas[part]) continue
      const result = schemas[part].safeParse(req[part] ?? {})
      if (result.success) valid[part] = result.data
      else Object.assign(fields, fieldErrors(result.error))
    }
    if (Object.keys(fields).length > 0) throw validationError(fields)
    req.valid = valid
    next()
  }
}
