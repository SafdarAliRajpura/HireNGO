import { z } from 'zod'
import { CATEGORIES, WORK_MODES } from '../constants/jobOptions.js'
import { CITY_MAX_LENGTH, INDIAN_STATES } from '../constants/places.js'
import {
  HOURS_PER_WEEK_MAX,
  HOURS_PER_WEEK_MIN,
  MAX_SKILLS,
  PICKABLE_INTENTS,
  SKILL_MAX_LENGTH,
} from '../constants/talentProfile.js'

// Inner spaces collapse to one, so "Data   entry" and "Data entry" are the same skill.
const tidy = (value) => value.trim().replace(/\s+/g, ' ')

/** The values in their first order, without repeats (ignoring case when caseless is set). */
function withoutRepeats(values, { caseless = false } = {}) {
  const seen = new Set()
  return values.filter((value) => {
    const key = caseless ? value.toLowerCase() : value
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** A list of choices from values, each kept once. unknown replaces the message for a value not in the list. */
function choices(values, name, plural, unknown = `Unknown ${name}. Use one of: ${values.join(', ')}.`) {
  return z
    .array(z.enum(values, { error: unknown }), {
      error: `${plural} must be a list.`,
    })
    .max(values.length * 2, `Pick each ${name} once.`)
    .transform((list) => withoutRepeats(list))
    .default([])
}

const skill = z
  .string({ error: 'Each skill must be text.' })
  .transform(tidy)
  .pipe(
    z
      .string()
      .min(1, 'A skill cannot be blank.')
      .max(SKILL_MAX_LENGTH, `Keep each skill to ${SKILL_MAX_LENGTH} characters.`),
  )

const hoursMessage = `Hours a week must be a whole number from ${HOURS_PER_WEEK_MIN} to ${HOURS_PER_WEEK_MAX}.`

/**
 * PUT /api/v1/me/profile. The whole profile: a field left out is saved empty. onboarded: true
 * marks onboarding as finished (once; later saves keep the first time).
 */
export const talentProfileBody = z.strictObject({
  intents: choices(
    PICKABLE_INTENTS,
    'intent',
    'Intents',
    `Unknown intent. Use one of: ${PICKABLE_INTENTS.join(', ')}. Projects are coming soon.`,
  ),
  causes: choices(CATEGORIES, 'cause', 'Causes'),
  skills: z
    .array(skill, { error: 'Skills must be a list.' })
    .max(MAX_SKILLS, `Pick up to ${MAX_SKILLS} skills.`)
    .transform((list) => withoutRepeats(list, { caseless: true }))
    .default([]),
  availability: z
    .strictObject(
      {
        hoursPerWeek: z
          .int({ error: hoursMessage })
          .min(HOURS_PER_WEEK_MIN, hoursMessage)
          .max(HOURS_PER_WEEK_MAX, hoursMessage)
          .nullable()
          .default(null),
        modes: choices(WORK_MODES, 'work mode', 'Work modes'),
      },
      { error: 'Availability must be an object.' },
    )
    .prefault({}),
  location: z
    .strictObject(
      {
        city: z
          .string({ error: 'City must be text.' })
          .transform(tidy)
          .pipe(z.string().max(CITY_MAX_LENGTH, `Keep the city to ${CITY_MAX_LENGTH} characters.`))
          .default(''),
        state: z
          .union([z.literal(''), z.enum(INDIAN_STATES)], {
            error: 'Pick a state or union territory of India from the list.',
          })
          .default(''),
      },
      { error: 'Location must be an object.' },
    )
    .prefault({}),
  onboarded: z.boolean({ error: 'onboarded must be true or false.' }).optional(),
})
