import { z } from 'zod'
import { CATEGORIES, COMMITMENTS, JOB_SORTS, JOB_TYPES, WORK_MODES } from '../constants/jobOptions.js'
import { MAX_LIMIT, MAX_PAGE } from '../constants/paging.js'
import { INDIAN_STATES } from '../constants/places.js'
import { SDG_MAX, SDG_MIN } from '../constants/sdgs.js'

// An empty query value (?category=) means the same as leaving it out.
const blankToUndefined = (value) => (value === '' ? undefined : value)
export const optional = (schema) => z.preprocess(blankToUndefined, schema.optional())

const choice = (values, name) =>
  optional(z.enum(values, { error: `Unknown ${name}. Use one of: ${values.join(', ')}.` }))

export function wholeNumber(name, max) {
  const message = `${name} must be a whole number from 1 to ${max}.`
  return optional(
    z
      .string({ error: message })
      .regex(/^\d{1,6}$/, message)
      .transform(Number)
      .pipe(z.number().int().min(1, message).max(max, message)),
  )
}

const categoryMessage = `Unknown category. Use one of: ${CATEGORIES.join(', ')}.`

// One cause or several (?category=education&category=healthcare), as a list without repeats.
// Empty values are dropped, so ?category= still means every cause. The NGO directory uses it too.
export const categories = optional(
  z
    .union([z.string(), z.array(z.string())], { error: categoryMessage })
    .transform((value) => [...new Set((Array.isArray(value) ? value : [value]).filter(Boolean))])
    .refine((list) => list.every((id) => CATEGORIES.includes(id)), { error: categoryMessage }),
)

const sdgMessage = `Unknown goal. Use a goal number from ${SDG_MIN} to ${SDG_MAX}, as in ?sdg=4.`

// One UN Sustainable Development Goal, by number (?sdg=4). The NGO directory uses it too.
export const sdg = optional(
  z
    .string({ error: sdgMessage })
    .regex(/^\d{1,2}$/, sdgMessage)
    .transform(Number)
    .pipe(z.number().int().min(SDG_MIN, sdgMessage).max(SDG_MAX, sdgMessage)),
)

// Long enough for any Indian city's name.
export const CITY_MAX_LENGTH = 60
const cityMessage = `city must be a single city name of up to ${CITY_MAX_LENGTH} characters.`

// A role's state is always one of these names, as written here (?state=Tamil%20Nadu).
const state = optional(
  z.enum(INDIAN_STATES, { error: 'Unknown state. Use a state or union territory of India, as in ?state=Tamil%20Nadu.' }),
)

/** GET /api/v1/opportunities. Unknown parameters are refused. */
export const listOpportunitiesQuery = z.strictObject({
  q: optional(z.string({ error: 'q must be a single search term.' })),
  category: categories,
  sdg,
  state,
  city: optional(z.string({ error: cityMessage }).trim().max(CITY_MAX_LENGTH, cityMessage)),
  type: choice(JOB_TYPES, 'type'),
  commitment: choice(COMMITMENTS, 'commitment'),
  mode: choice(WORK_MODES, 'mode'),
  sort: choice(JOB_SORTS, 'sort'),
  page: wholeNumber('page', MAX_PAGE),
  limit: wholeNumber('limit', MAX_LIMIT),
})

/** GET /api/v1/opportunities/cities: the cities of one state, or of all of them; of one type of role, or all. */
export const listCitiesQuery = z.strictObject({ state, type: choice(JOB_TYPES, 'type') })

/** GET /api/v1/opportunities/states: the states of one type of role, or of all of them. */
export const listStatesQuery = z.strictObject({ type: choice(JOB_TYPES, 'type') })
