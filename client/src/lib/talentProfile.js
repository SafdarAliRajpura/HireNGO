import { onboarding } from '../data/onboarding.js'
import { SKILL_SUGGESTION_COUNT, skillSuggestions } from '../data/skills.js'
import { requestProblem } from './account.js'
import { sendJson } from './api.js'

// The talent profile that onboarding fills (GET and PUT /api/v1/me/profile), and the checks the
// onboarding steps run before saving. The server has the final say on every rule.

export const PROFILE_API = '/me/profile'

export const MAX_SKILLS = 30
export const SKILL_MAX_LENGTH = 50
export const CITY_MAX_LENGTH = 80
export const HOURS_MIN = 1
export const HOURS_MAX = 60

const [, , skillsCopy, availabilityCopy] = onboarding.steps

// The onboarding form keeps the profile flat. hours is the text of its input ('' for none).
export const EMPTY_DRAFT = { intents: [], causes: [], skills: [], hours: '', modes: [], city: '', state: '' }

// The draft fields each step asks about, so Skip can put back what was saved.
export const STEP_FIELDS = {
  intent: ['intents'],
  causes: ['causes'],
  skills: ['skills'],
  availability: ['hours', 'modes', 'city', 'state'],
}

/** The step to open first: the one named in ?step= (as the home's links do), else the first. */
export function startingStep(stepId) {
  return Math.max(0, onboarding.steps.findIndex((step) => step.id === stepId))
}

/** The onboarding draft for a profile from the API. */
export function draftFrom(profile) {
  if (!profile) return { ...EMPTY_DRAFT }
  const hours = profile.availability?.hoursPerWeek
  return {
    intents: profile.intents ?? [],
    causes: profile.causes ?? [],
    skills: profile.skills ?? [],
    hours: hours == null ? '' : String(hours),
    modes: profile.availability?.modes ?? [],
    city: profile.location?.city ?? '',
    state: profile.location?.state ?? '',
  }
}

/** The PUT body for a draft. onboarded: true marks onboarding as finished. */
export function profileBody(draft, { onboarded = false } = {}) {
  const hours = draft.hours.trim()
  return {
    intents: draft.intents,
    causes: draft.causes,
    skills: draft.skills,
    availability: { hoursPerWeek: hours === '' ? null : Number(hours), modes: draft.modes },
    location: { city: draft.city.trim(), state: draft.state },
    ...(onboarded ? { onboarded: true } : {}),
  }
}

const STEP_ORDER = onboarding.steps.map((step) => step.id)

/** The draft with one step's answers put back to what was last saved. */
export function withSaved(draft, saved, stepId) {
  const restored = Object.fromEntries((STEP_FIELDS[stepId] ?? []).map((field) => [field, saved[field]]))
  return { ...draft, ...restored }
}

/**
 * draft's answers up to and including stepId, with the answers of later steps taken from rest.
 * A save sends only the steps the person has confirmed, so an unfinished later step (left with
 * Back) is neither sent nor lost: throughStep(draft, saved, step) is what to save, and
 * throughStep(stored, draft, step) the draft to carry on with.
 */
export function throughStep(draft, rest, stepId) {
  const later = STEP_ORDER.slice(STEP_ORDER.indexOf(stepId) + 1)
  return later.reduce((result, id) => withSaved(result, rest, id), draft)
}

/** list with value added (on) or taken out (off), keeping the order of `order` when given. */
export function toggle(list, value, on, order) {
  const next = on ? (list.includes(value) ? list : [...list, value]) : list.filter((item) => item !== value)
  return order ? order.filter((item) => next.includes(item)) : next
}

/** Typed text with outer spaces trimmed and inner spaces collapsed, as the server stores it. */
export function tidyText(value) {
  return value.trim().replace(/\s+/g, ' ')
}

/**
 * Adds a typed skill to the list. Returns { skills } with the new list, or { error } with a
 * message when the skill is blank, too long, already listed (in any case) or one too many.
 */
export function addSkill(skills, value) {
  const skill = tidyText(value)
  const { errors } = skillsCopy
  if (!skill) return { error: errors.blank }
  if (skill.length > SKILL_MAX_LENGTH) return { error: errors.tooLong }
  if (skills.some((item) => item.toLowerCase() === skill.toLowerCase())) return { error: errors.repeated }
  if (skills.length >= MAX_SKILLS) return { error: errors.tooMany }
  return { skills: [...skills, skill] }
}

/**
 * Skills to suggest: those for the chosen causes first, then ones every cause needs, each once,
 * up to `count`. Skills already listed stay in, so they show as picked.
 */
export function suggestedSkills(causes, count = SKILL_SUGGESTION_COUNT) {
  const fromCauses = causes.flatMap((cause) => skillSuggestions.byCause[cause] ?? [])
  return [...new Set([...fromCauses, ...skillSuggestions.common])].slice(0, count)
}

/** The problem with the hours field, or null. Empty is fine: it is optional. */
export function hoursProblem(value) {
  const hours = value.trim()
  if (hours === '') return null
  if (!/^\d{1,3}$/.test(hours)) return availabilityCopy.hours.invalid
  const number = Number(hours)
  return number < HOURS_MIN || number > HOURS_MAX ? availabilityCopy.hours.invalid : null
}

/** Checks the availability step. Returns a message for each field with a problem. */
export function validateAvailability(draft) {
  const errors = {}
  const hours = hoursProblem(draft.hours)
  if (hours) errors.hours = hours
  if (tidyText(draft.city).length > CITY_MAX_LENGTH) errors.city = availabilityCopy.city.tooLong
  return errors
}

// The API's field names (before any ".0") and the draft field each belongs to.
const API_FIELDS = {
  intents: 'intents',
  causes: 'causes',
  skills: 'skill',
  'availability.hoursPerWeek': 'hours',
  'availability.modes': 'modes',
  'location.city': 'city',
  'location.state': 'state',
}

/**
 * Turns a failed save (an ApiError) into { fields, message }: fields holds messages for draft
 * fields (skill is the typed skill), message one for the step as a whole (or null).
 */
export function saveFailure(error) {
  if (error.code !== 'VALIDATION_FAILED' || !error.fields) return { fields: {}, message: requestProblem(error) }
  const fields = {}
  for (const [key, message] of Object.entries(error.fields)) {
    const field = API_FIELDS[key.replace(/\.\d+$/, '')]
    if (field) fields[field] ??= message
  }
  return Object.keys(fields).length > 0 ? { fields, message: null } : { fields, message: onboarding.refused }
}

/** Saves the whole profile and returns it as the server stored it. */
export async function saveProfile(body) {
  const { profile } = await sendJson(PROFILE_API, body, { method: 'PUT' })
  return profile
}
