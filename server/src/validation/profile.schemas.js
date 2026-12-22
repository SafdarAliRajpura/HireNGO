import { z } from 'zod'
import { NAME_MAX_LENGTH } from '../constants/accounts.js'
import { CATEGORIES, WORK_MODES } from '../constants/jobOptions.js'
import { CITY_MAX_LENGTH, INDIAN_STATES } from '../constants/places.js'
import {
  ABOUT_MAX_LENGTH,
  EARLIEST_YEAR,
  EMPLOYER_MAX_LENGTH,
  EXPERIENCE_SUMMARY_MAX_LENGTH,
  HEADLINE_MAX_LENGTH,
  HOURS_PER_WEEK_MAX,
  HOURS_PER_WEEK_MIN,
  INSTITUTION_MAX_LENGTH,
  LANGUAGE_LEVELS,
  LANGUAGE_MAX_LENGTH,
  LINK_LABEL_MAX_LENGTH,
  LINK_URL_MAX_LENGTH,
  MAX_EDUCATION,
  MAX_EXPERIENCE,
  MAX_LANGUAGES,
  MAX_LINKS,
  MAX_SKILLS,
  PICKABLE_INTENTS,
  QUALIFICATION_MAX_LENGTH,
  ROLE_TITLE_MAX_LENGTH,
  SKILL_MAX_LENGTH,
  STUDY_YEARS_AHEAD,
} from '../constants/talentProfile.js'

// Inner spaces collapse to one, so "Data   entry" and "Data entry" are the same skill.
const tidy = (value) => value.trim().replace(/\s+/g, ' ')

// Longer text keeps its line breaks, with at most one blank line in a row.
const tidyLines = (value) =>
  value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const text = (name) => z.string({ error: `${name} must be text.` })

/**
 * Text that must be filled in: tidied, then at least `min` characters (`missing` otherwise).
 * Account settings use it for the name too.
 */
export function requiredText(name, min, max, missing) {
  return text(name)
    .transform(tidy)
    .pipe(z.string().min(min, missing).max(max, `Keep the ${name.toLowerCase()} to ${max} characters.`))
}

/** Text that may be left empty: '' and null are both saved as null. */
function optionalText(name, max, tidyWith = tidy) {
  return text(name)
    .transform(tidyWith)
    .pipe(z.string().max(max, `Keep the ${name.toLowerCase()} to ${max} characters.`))
    .transform((value) => value || null)
    .nullable()
}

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
}

/** A list of at most max items, each checked by item. */
function list(item, plural, max, tooMany) {
  return z.array(item, { error: `${plural} must be a list.` }).max(max, tooMany)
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

// The fields onboarding asks for, without the defaults PUT gives them.
const intents = choices(
  PICKABLE_INTENTS,
  'intent',
  'Intents',
  `Unknown intent. Use one of: ${PICKABLE_INTENTS.join(', ')}. Projects are coming soon.`,
)
const causes = choices(CATEGORIES, 'cause', 'Causes')
const skills = z
  .array(skill, { error: 'Skills must be a list.' })
  .max(MAX_SKILLS, `Pick up to ${MAX_SKILLS} skills.`)
  .transform((values) => withoutRepeats(values, { caseless: true }))
const availability = z.strictObject(
  {
    hoursPerWeek: z
      .int({ error: hoursMessage })
      .min(HOURS_PER_WEEK_MIN, hoursMessage)
      .max(HOURS_PER_WEEK_MAX, hoursMessage)
      .nullable()
      .default(null),
    modes: choices(WORK_MODES, 'work mode', 'Work modes').default([]),
  },
  { error: 'Availability must be an object.' },
)
const location = z.strictObject(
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

/**
 * PUT /api/v1/me/profile, which onboarding uses. Its fields as a whole: one left out is saved
 * empty. The editor's other fields stay as they are. onboarded: true marks onboarding as
 * finished (once; later saves keep the first time).
 */
export const talentProfileBody = z.strictObject({
  intents: intents.default([]),
  causes: causes.default([]),
  skills: skills.default([]),
  availability: availability.prefault({}),
  location: location.prefault({}),
  onboarded: z.boolean({ error: 'onboarded must be true or false.' }).optional(),
})

// The editor's lists.

/** "2024-06" for the month a date falls in (in India, where the site is used). */
export function monthOf(date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(date)
}

function month(name) {
  const message = `${name} must be a month, such as 2024-06.`
  return z.string({ error: message }).regex(/^\d{4}-(0[1-9]|1[0-2])$/, message)
}

const language = z.strictObject(
  {
    name: requiredText('Language', 2, LANGUAGE_MAX_LENGTH, 'Enter the language, such as Hindi.'),
    level: z.enum(LANGUAGE_LEVELS, { error: `Pick how well you speak it: ${LANGUAGE_LEVELS.join(', ')}.` }),
  },
  { error: 'Each language must be an object.' },
)

const languages = list(language, 'Languages', MAX_LANGUAGES, `Add up to ${MAX_LANGUAGES} languages.`).superRefine(
  (values, ctx) => {
    const seen = new Set()
    values.forEach((value, index) => {
      const key = value.name.toLowerCase()
      if (seen.has(key)) ctx.addIssue({ code: 'custom', path: [index, 'name'], message: 'This language is listed already.' })
      seen.add(key)
    })
  },
)

const experienceItem = z
  .strictObject(
    {
      title: requiredText('Role', 2, ROLE_TITLE_MAX_LENGTH, 'Enter your role, such as Field coordinator.'),
      organization: requiredText('Organization', 2, EMPLOYER_MAX_LENGTH, 'Enter where you worked or volunteered.'),
      start: month('Start'),
      end: month('End').nullable().default(null),
      current: z.boolean({ error: 'current must be true or false.' }).default(false),
      summary: optionalText('Summary', EXPERIENCE_SUMMARY_MAX_LENGTH, tidyLines).default(null),
    },
    { error: 'Each role must be an object.' },
  )
  .superRefine((item, ctx) => {
    const now = monthOf(new Date())
    if (item.start < `${EARLIEST_YEAR}-01`) {
      ctx.addIssue({ code: 'custom', path: ['start'], message: `Enter a start date from ${EARLIEST_YEAR} on.` })
    } else if (item.start > now) {
      ctx.addIssue({ code: 'custom', path: ['start'], message: 'The start date cannot be in the future.' })
    }
    if (item.current) return
    if (!item.end) {
      ctx.addIssue({ code: 'custom', path: ['end'], message: 'Enter when this ended, or mark it as your current role.' })
    } else if (item.end > now) {
      ctx.addIssue({ code: 'custom', path: ['end'], message: 'The end date cannot be in the future.' })
    } else if (item.end < item.start) {
      ctx.addIssue({ code: 'custom', path: ['end'], message: 'The end date cannot be before the start date.' })
    }
  })
  .transform((item) => (item.current ? { ...item, end: null } : item))

/** Current roles first, then the most recently ended, then the most recently started. */
function newestFirst(items) {
  const key = (item) => `${item.current ? '1' : '0'}${item.end ?? ''}${item.start}`
  return items.toSorted((a, b) => key(b).localeCompare(key(a)))
}

const yearMessage = (latest) => `Enter a year from ${EARLIEST_YEAR} to ${latest}.`

const educationItem = z.strictObject(
  {
    institution: requiredText('Institution', 2, INSTITUTION_MAX_LENGTH, 'Enter the school, college or institute.'),
    qualification: requiredText('Qualification', 2, QUALIFICATION_MAX_LENGTH, 'Enter what you studied, such as BA in Sociology.'),
    year: z
      .int({ error: () => yearMessage(new Date().getFullYear() + STUDY_YEARS_AHEAD) })
      .superRefine((value, ctx) => {
        const latest = new Date().getFullYear() + STUDY_YEARS_AHEAD
        if (value < EARLIEST_YEAR || value > latest) ctx.addIssue({ code: 'custom', message: yearMessage(latest) })
      })
      .nullable()
      .default(null),
  },
  { error: 'Each course must be an object.' },
)

/** Courses by the year they end, latest first; those without a year keep their place at the end. */
function latestFirst(items) {
  return items.toSorted((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity))
}

const linkMessage = 'Enter a web address, such as https://myportfolio.in.'

/** "myportfolio.in" becomes "https://myportfolio.in"; anything but an http(s) address with a dot is refused. */
function toLink(value, ctx) {
  const trimmed = value.trim()
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withScheme)
    if (['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') && url.href.length <= LINK_URL_MAX_LENGTH) {
      return url.pathname === '/' && !url.search && !url.hash ? url.origin : url.href
    }
  } catch {
    // Reported below.
  }
  ctx.addIssue({ code: 'custom', message: trimmed ? linkMessage : 'Enter the link’s address.' })
  return z.NEVER
}

const link = z.strictObject(
  {
    label: requiredText('Label', 2, LINK_LABEL_MAX_LENGTH, 'Name the link, such as Portfolio.'),
    url: text('Address').transform(toLink),
  },
  { error: 'Each link must be an object.' },
)

/**
 * PATCH /api/v1/me/profile, which the profile editor uses: only the fields sent change. name is
 * the account's name. Lists replace the saved list; roles come back newest first and courses
 * latest first.
 */
export const talentProfilePatch = z.strictObject({
  name: requiredText('Name', 1, NAME_MAX_LENGTH, 'Enter your name.').optional(),
  headline: optionalText('Headline', HEADLINE_MAX_LENGTH).optional(),
  about: optionalText('About', ABOUT_MAX_LENGTH, tidyLines).optional(),
  intents: intents.optional(),
  causes: causes.optional(),
  skills: skills.optional(),
  availability: availability.optional(),
  location: location.optional(),
  languages: languages.optional(),
  experience: list(experienceItem, 'Experience', MAX_EXPERIENCE, `Add up to ${MAX_EXPERIENCE} roles.`)
    .transform(newestFirst)
    .optional(),
  education: list(educationItem, 'Education', MAX_EDUCATION, `Add up to ${MAX_EDUCATION} courses.`)
    .transform(latestFirst)
    .optional(),
  links: list(link, 'Links', MAX_LINKS, `Add up to ${MAX_LINKS} links.`).optional(),
})
