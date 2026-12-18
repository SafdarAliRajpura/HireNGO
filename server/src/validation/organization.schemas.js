import { z } from 'zod'
import { CATEGORIES } from '../constants/jobOptions.js'
import {
  DARPAN_ID_EXAMPLE,
  DARPAN_ID_PATTERN,
  DOCUMENT_KINDS,
  EMAIL_MAX_LENGTH,
  FOUNDED_YEAR_MIN,
  LEGAL_TYPES,
  ORG_CAUSES_MAX,
  ORG_CAUSES_MIN,
  ORG_DESCRIPTION_MAX_LENGTH,
  ORG_NAME_MAX_LENGTH,
  ORG_NAME_MIN_LENGTH,
  PHONE_DIGITS_MAX,
  PHONE_DIGITS_MIN,
  PHONE_PATTERN,
  REGISTRATION_NUMBER_MAX_LENGTH,
  WEBSITE_MAX_LENGTH,
} from '../constants/organizations.js'
import { CITY_MAX_LENGTH, INDIAN_STATES } from '../constants/places.js'

// Inner spaces collapse to one.
const tidy = (value) => value.trim().replace(/\s+/g, ' ')

const text = (name) => z.string({ error: `${name} must be text.` })

const websiteMessage = 'Enter a web address such as https://example.org.'

/** "example.org" becomes "https://example.org"; anything but an http(s) address with a dot is refused. */
function toWebsite(value, ctx) {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withScheme)
    if (['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') && withScheme.length <= WEBSITE_MAX_LENGTH) {
      // A bare site keeps no trailing slash: https://example.org, not https://example.org/.
      return url.pathname === '/' && !url.search && !url.hash ? url.origin : url.href
    }
  } catch {
    // Reported below.
  }
  ctx.addIssue({ code: 'custom', message: websiteMessage })
  return z.NEVER
}

const phoneMessage = `Enter a phone number with ${PHONE_DIGITS_MIN} to ${PHONE_DIGITS_MAX} digits, such as +91 98765 43210.`

const foundedMessage = () => `Enter the year it was founded, from ${FOUNDED_YEAR_MIN} to ${new Date().getFullYear()}.`

// Each profile field, as the organization step and later the profile editor send it.
const fields = {
  name: text('Name')
    .transform(tidy)
    .pipe(
      z
        .string()
        .min(ORG_NAME_MIN_LENGTH, 'Enter your organization’s name.')
        .max(ORG_NAME_MAX_LENGTH, `Keep the name to ${ORG_NAME_MAX_LENGTH} characters.`),
    ),
  legalType: z.enum(LEGAL_TYPES, { error: 'Choose whether it is a trust, a society or a Section 8 company.' }),
  description: text('Description')
    .transform((value) => value.trim())
    .pipe(
      z
        .string()
        .min(1, 'Describe your organization in a few sentences.')
        .max(ORG_DESCRIPTION_MAX_LENGTH, `Keep the description to ${ORG_DESCRIPTION_MAX_LENGTH} characters.`),
    ),
  website: z.union([text('Website').transform(toWebsite), z.null()], { error: websiteMessage }),
  email: text('Email')
    .transform((value) => value.trim().toLowerCase())
    .pipe(z.email('Enter an email address such as contact@example.org.').max(EMAIL_MAX_LENGTH, 'This email address is too long.')),
  phone: text('Phone')
    .transform(tidy)
    .pipe(
      z
        .string()
        .regex(PHONE_PATTERN, phoneMessage)
        .refine((value) => {
          const digits = value.replace(/\D/g, '').length
          return digits >= PHONE_DIGITS_MIN && digits <= PHONE_DIGITS_MAX
        }, phoneMessage),
    ),
  city: text('City')
    .transform(tidy)
    .pipe(z.string().min(1, 'Enter the city.').max(CITY_MAX_LENGTH, `Keep the city to ${CITY_MAX_LENGTH} characters.`)),
  state: z.enum(INDIAN_STATES, { error: 'Pick a state or union territory of India from the list.' }),
  foundedYear: z
    .int({ error: foundedMessage })
    .min(FOUNDED_YEAR_MIN, { error: foundedMessage })
    .refine((year) => year <= new Date().getFullYear(), { error: foundedMessage })
    .nullable(),
  causes: z
    .array(z.enum(CATEGORIES, { error: `Unknown cause. Use one of: ${CATEGORIES.join(', ')}.` }), {
      error: 'Causes must be a list.',
    })
    .transform((list) => [...new Set(list)])
    .pipe(
      z
        .array(z.string())
        .min(ORG_CAUSES_MIN, 'Pick at least one cause.')
        .max(ORG_CAUSES_MAX, `Pick up to ${ORG_CAUSES_MAX} causes.`),
    ),
}

/** POST /api/v1/orgs: a new organization. Website and the founding year may be left out. */
export const organizationBody = z.strictObject({
  ...fields,
  website: fields.website.default(null),
  foundedYear: fields.foundedYear.default(null),
})

/** PATCH /api/v1/orgs/:orgId: any of the profile fields, at least one. */
export const organizationPatch = z
  .strictObject(fields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, { error: 'Send at least one field to change.' })

export const darpanIdMessage = `Enter the Darpan ID as two letters, the year and seven digits, such as ${DARPAN_ID_EXAMPLE}.`

/**
 * PUT /api/v1/orgs/:orgId/verification: the Darpan ID and registration number, saved as a draft.
 * Either may be empty until the details are submitted. The Darpan ID is read in capitals,
 * without spaces.
 */
export const verificationBody = z.strictObject({
  darpanId: text('Darpan ID')
    .transform((value) => value.replace(/\s+/g, '').toUpperCase())
    .refine((value) => value === '' || DARPAN_ID_PATTERN.test(value), darpanIdMessage)
    .transform((value) => value || null)
    .default(null),
  registrationNumber: text('Registration number')
    .transform(tidy)
    .pipe(
      z
        .string()
        .max(REGISTRATION_NUMBER_MAX_LENGTH, `Keep the registration number to ${REGISTRATION_NUMBER_MAX_LENGTH} characters.`),
    )
    .transform((value) => value || null)
    .default(null),
})

/** POST /api/v1/orgs/:orgId/verification/documents?kind=registration */
export const documentQuery = z.strictObject({
  kind: z.enum(DOCUMENT_KINDS, { error: `Unknown document kind. Use one of: ${DOCUMENT_KINDS.join(', ')}.` }),
})
