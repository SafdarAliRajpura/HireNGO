import { onboarding } from '../data/onboarding.js'
import { talentProfile } from '../data/talentProfile.js'
import { NAME_MAX_LENGTH } from './account.js'
import { sendFile, sendJson } from './api.js'
import { requestFailure } from './ngoOrganization.js'
import { websiteLink } from './orgProfile.js'
import { PROFILE_API, addSkill, draftFrom, tidyText as tidy, validateAvailability } from './talentProfile.js'

// The talent profile editor at /app/profile: its sections, the draft each one edits, the checks
// they run before saving, and the preview built from the saved profile and the open drafts.
// The server has the final say; these limits match server/src/constants/talentProfile.js.

export const TALENT_PROFILE_PATH = '/app/profile'
export const CV_API = `${PROFILE_API}/cv`

export const HEADLINE_MAX_LENGTH = 120
export const ABOUT_MAX_LENGTH = 2000
export const MAX_EXPERIENCE = 20
export const ROLE_TITLE_MAX_LENGTH = 100
export const EMPLOYER_MAX_LENGTH = 120
export const EXPERIENCE_SUMMARY_MAX_LENGTH = 500
export const MAX_EDUCATION = 10
export const INSTITUTION_MAX_LENGTH = 120
export const QUALIFICATION_MAX_LENGTH = 100
export const MAX_LANGUAGES = 10
export const LANGUAGE_MAX_LENGTH = 40
export const MAX_LINKS = 5
export const LINK_LABEL_MAX_LENGTH = 40
export const LINK_URL_MAX_LENGTH = 200
export const EARLIEST_YEAR = 1950
export const STUDY_YEARS_AHEAD = 7
export const CV_MAX_BYTES = 5 * 1024 * 1024
export const CV_TYPES = ['application/pdf']

// The sections in page order, and the API fields each one changes.
export const PROFILE_SECTIONS = ['basics', 'about', 'experience', 'education', 'skills', 'looking', 'availability', 'cv', 'links']
export const SECTION_FIELDS = {
  basics: ['name', 'headline'],
  about: ['about'],
  experience: ['experience'],
  education: ['education'],
  skills: ['skills', 'languages'],
  looking: ['intents', 'causes'],
  availability: ['availability', 'location'],
  cv: ['cv'],
  links: ['links'],
}

// The section that sets each item of the completeness meter.
export const ITEM_SECTIONS = {
  name: 'basics',
  headline: 'basics',
  city: 'availability',
  skills: 'skills',
  causes: 'looking',
  background: 'experience',
  cv: 'cv',
}

/** The editor with one section open, as the talent home's links open it: /app/profile?edit=cv. */
export function sectionPath(sectionId) {
  return sectionId ? `${TALENT_PROFILE_PATH}?edit=${encodeURIComponent(sectionId)}` : TALENT_PROFILE_PATH
}

/** The section named in ?edit=, or null when it names none. */
export function sectionToOpen(value) {
  return PROFILE_SECTIONS.includes(value) ? value : null
}

const errors = talentProfile.errors
const length = (value) => [...value].length
const pick = (object, keys) => Object.fromEntries(keys.map((key) => [key, object[key]]))

// Rows of the editor's lists. Each has a key that stays put while rows are added and removed.
let lastRowKey = 0
const nextKey = () => {
  lastRowKey += 1
  return lastRowKey
}

/** "2021-04" as its parts for the month list and the year field: { month: '4', year: '2021' }. */
function monthParts(value) {
  const [year = '', month = ''] = value ? value.split('-') : []
  return { year, month: month ? String(Number(month)) : '' }
}

export function experienceRow(item = {}) {
  const start = monthParts(item.start)
  const end = monthParts(item.end)
  return {
    key: nextKey(),
    title: item.title ?? '',
    organization: item.organization ?? '',
    startMonth: start.month,
    startYear: start.year,
    endMonth: end.month,
    endYear: end.year,
    current: Boolean(item.current),
    summary: item.summary ?? '',
  }
}

export function educationRow(item = {}) {
  return {
    key: nextKey(),
    institution: item.institution ?? '',
    qualification: item.qualification ?? '',
    year: item.year ? String(item.year) : '',
  }
}

export function languageRow(item = {}) {
  return { key: nextKey(), name: item.name ?? '', level: item.level ?? '' }
}

export function linkRow(item = {}) {
  return { key: nextKey(), label: item.label ?? '', url: item.url ?? '' }
}

// Whether a row holds anything; empty rows are not sent.
const FILLED = {
  experience: (row) =>
    [row.title, row.organization, row.startMonth, row.startYear, row.endMonth, row.endYear, row.summary].some((value) => value.trim()),
  education: (row) => [row.institution, row.qualification, row.year].some((value) => value.trim()),
  languages: (row) => Boolean(row.name.trim() || row.level),
  links: (row) => Boolean(row.label.trim() || row.url.trim()),
}

/** The draft index of each row that will be sent. */
function sentIndexes(list, rows) {
  return rows.flatMap((row, index) => (FILLED[list](row) ? [index] : []))
}

/** "2021-04" from a month ('4') and a year ('2021'), or null when they do not make a month. */
function monthValue(month, year) {
  const y = year.trim()
  return month && /^\d{4}$/.test(y) ? `${y}-${month.padStart(2, '0')}` : null
}

/** "2026-12" for the month a date falls in. */
export function monthOf(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** Current roles first, then the most recently ended, then the most recently started. */
export function newestFirst(items) {
  const key = (item) => `${item.current ? '1' : '0'}${item.end ?? ''}${item.start}`
  return items.toSorted((a, b) => key(b).localeCompare(key(a)))
}

/** Courses by the year they end, latest first; those without a year keep their place at the end. */
export function latestFirst(items) {
  return items.toSorted((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity))
}

/** The draft a section edits, from the saved profile. Text fields hold their input's text. */
export function sectionDraft(sectionId, profile) {
  switch (sectionId) {
    case 'basics':
      return { name: profile.name, headline: profile.headline }
    case 'about':
      return { about: profile.about }
    case 'experience':
      return { experience: profile.experience.map(experienceRow) }
    case 'education':
      return { education: profile.education.map(educationRow) }
    case 'skills':
      return { skills: [...profile.skills], skillText: '', skillError: null, languages: profile.languages.map(languageRow) }
    case 'looking':
      return { intents: [...profile.intents], causes: [...profile.causes] }
    case 'availability':
      return pick(draftFrom(profile), ['hours', 'modes', 'city', 'state'])
    case 'cv':
      return { file: null, remove: false }
    case 'links':
      return { links: profile.links.map(linkRow) }
    default:
      return {}
  }
}

/** The skills to send: the list, with a skill still typed in the field added (when it can be). */
function skillsWithTyped(draft) {
  if (!draft.skillText.trim()) return draft.skills
  return addSkill(draft.skills, draft.skillText).skills ?? draft.skills
}

/** The PATCH /me/profile body for a section's draft. */
export function sectionBody(sectionId, draft) {
  switch (sectionId) {
    case 'experience':
      return {
        experience: draft.experience.filter(FILLED.experience).map((row) => ({
          title: row.title,
          organization: row.organization,
          start: monthValue(row.startMonth, row.startYear),
          end: row.current ? null : monthValue(row.endMonth, row.endYear),
          current: row.current,
          summary: row.summary,
        })),
      }
    case 'education':
      return {
        education: draft.education.filter(FILLED.education).map((row) => ({
          institution: row.institution,
          qualification: row.qualification,
          year: row.year.trim() ? Number(row.year.trim()) : null,
        })),
      }
    case 'skills':
      return {
        skills: skillsWithTyped(draft),
        languages: draft.languages.filter(FILLED.languages).map(({ name, level }) => ({ name, level })),
      }
    case 'availability': {
      const hours = draft.hours.trim()
      return {
        availability: { hoursPerWeek: hours === '' ? null : Number(hours), modes: draft.modes },
        location: { city: draft.city, state: draft.state },
      }
    }
    case 'links':
      return { links: draft.links.filter(FILLED.links).map(({ label, url }) => ({ label, url })) }
    default:
      return pick(draft, SECTION_FIELDS[sectionId])
  }
}

/** The problem with a month and year of a role, or null. now is "2026-12". */
function dateProblem(month, year, missing, now) {
  if (!month || !year.trim()) return missing
  if (!/^\d{4}$/.test(year.trim())) return errors.yearInvalid
  const value = monthValue(month, year)
  if (value < `${EARLIEST_YEAR}-01`) return errors.tooEarly
  if (value > now) return errors.future
  return null
}

/** Adds a message for each text field of a row that is missing or too long. */
function checkText(problems, key, value, { min = 2, max, missing, tooLong }) {
  const text = tidy(value)
  if (length(text) < min) problems[key] = missing
  else if (length(text) > max) problems[key] = tooLong
}

function experienceProblems(rows, now) {
  const problems = {}
  const thisMonth = monthOf(now)
  rows.forEach((row, index) => {
    if (!FILLED.experience(row)) return
    const at = (field) => `experience.${index}.${field}`
    checkText(problems, at('title'), row.title, { max: ROLE_TITLE_MAX_LENGTH, missing: errors.titleMissing, tooLong: errors.titleTooLong })
    checkText(problems, at('organization'), row.organization, {
      max: EMPLOYER_MAX_LENGTH,
      missing: errors.organizationMissing,
      tooLong: errors.organizationTooLong,
    })
    const start = dateProblem(row.startMonth, row.startYear, errors.startMissing, thisMonth)
    if (start) problems[at('start')] = start
    if (!row.current) {
      const end = dateProblem(row.endMonth, row.endYear, errors.endMissing, thisMonth)
      if (end) problems[at('end')] = end
      else if (!start && monthValue(row.endMonth, row.endYear) < monthValue(row.startMonth, row.startYear)) {
        problems[at('end')] = errors.endBeforeStart
      }
    }
    if (length(row.summary.trim()) > EXPERIENCE_SUMMARY_MAX_LENGTH) problems[at('summary')] = errors.summaryTooLong
  })
  return problems
}

function educationProblems(rows, now) {
  const problems = {}
  const latest = now.getFullYear() + STUDY_YEARS_AHEAD
  rows.forEach((row, index) => {
    if (!FILLED.education(row)) return
    const at = (field) => `education.${index}.${field}`
    checkText(problems, at('institution'), row.institution, {
      max: INSTITUTION_MAX_LENGTH,
      missing: errors.institutionMissing,
      tooLong: errors.institutionTooLong,
    })
    checkText(problems, at('qualification'), row.qualification, {
      max: QUALIFICATION_MAX_LENGTH,
      missing: errors.qualificationMissing,
      tooLong: errors.qualificationTooLong,
    })
    const year = row.year.trim()
    if (year && (!/^\d{4}$/.test(year) || Number(year) < EARLIEST_YEAR || Number(year) > latest)) {
      problems[at('year')] = errors.courseYear(latest)
    }
  })
  return problems
}

function languageProblems(rows) {
  const problems = {}
  const seen = new Set()
  rows.forEach((row, index) => {
    if (!FILLED.languages(row)) return
    const at = (field) => `languages.${index}.${field}`
    const name = tidy(row.name).toLowerCase()
    checkText(problems, at('name'), row.name, { max: LANGUAGE_MAX_LENGTH, missing: errors.languageMissing, tooLong: errors.languageTooLong })
    if (!problems[at('name')] && seen.has(name)) problems[at('name')] = errors.languageRepeated
    seen.add(name)
    if (!row.level) problems[at('level')] = errors.levelMissing
  })
  return problems
}

function linkProblems(rows) {
  const problems = {}
  rows.forEach((row, index) => {
    if (!FILLED.links(row)) return
    const at = (field) => `links.${index}.${field}`
    checkText(problems, at('label'), row.label, { max: LINK_LABEL_MAX_LENGTH, missing: errors.labelMissing, tooLong: errors.labelTooLong })
    const url = websiteLink(row.url)
    if (url === '') problems[at('url')] = errors.urlMissing
    else if (url === null || url.length > LINK_URL_MAX_LENGTH) problems[at('url')] = errors.urlInvalid
  })
  return problems
}

/**
 * Checks a section's draft. Returns a message for each field with a problem, keyed by where it
 * shows: the list fields as the server keys them ("experience.0.start"), skill for the typed
 * skill, and the availability section's draft fields (hours, city).
 */
export function validateSection(sectionId, draft, now = new Date()) {
  switch (sectionId) {
    case 'basics': {
      const problems = {}
      checkText(problems, 'name', draft.name, { min: 1, max: NAME_MAX_LENGTH, missing: errors.nameMissing, tooLong: errors.nameTooLong })
      if (length(tidy(draft.headline)) > HEADLINE_MAX_LENGTH) problems.headline = errors.headlineTooLong
      return problems
    }
    case 'about':
      return length(draft.about.trim()) > ABOUT_MAX_LENGTH ? { about: errors.aboutTooLong } : {}
    case 'experience':
      return experienceProblems(draft.experience, now)
    case 'education':
      return educationProblems(draft.education, now)
    case 'skills': {
      const problems = languageProblems(draft.languages)
      if (draft.skillText.trim()) {
        const typed = addSkill(draft.skills, draft.skillText)
        if (typed.error) problems.skill = typed.error
      }
      return problems
    }
    case 'availability':
      return validateAvailability(draft)
    case 'links':
      return linkProblems(draft.links)
    default:
      return {}
  }
}

// The API's names for the availability section's fields, and the draft field each belongs to.
const AVAILABILITY_FIELDS = {
  'availability.hoursPerWeek': 'hours',
  'availability.modes': 'modes',
  'location.city': 'city',
  'location.state': 'state',
}
const LISTS = ['experience', 'education', 'languages', 'links']

/** Where a server field error shows in a section's form, or null when it is not about the section. */
function errorKey(sectionId, key, draft) {
  const [field, position, ...rest] = key.split('.')
  if (!SECTION_FIELDS[sectionId].includes(field)) return null
  if (sectionId === 'availability') return AVAILABILITY_FIELDS[key.replace(/\.\d+$/, '')] ?? null
  if (field === 'skills') return 'skill'
  if (field === 'intents' || field === 'causes') return field
  if (LISTS.includes(field) && position !== undefined) {
    const index = sentIndexes(field, draft[field])[Number(position)]
    return index === undefined || rest.length === 0 ? field : [field, index, ...rest].join('.')
  }
  return field
}

/**
 * Turns a failed save (an ApiError) into { fields, message }. Field errors about this section
 * are kept, keyed as validateSection keys them; a row's index is moved back past any blank rows,
 * which were not sent. Other failures give a message for the section as a whole.
 */
export function sectionFailure(sectionId, error, draft) {
  if (error.code !== 'VALIDATION_FAILED' || !error.fields) return requestFailure(error, [])
  const fields = {}
  for (const [key, message] of Object.entries(error.fields)) {
    const at = errorKey(sectionId, key, draft)
    if (at) fields[at] ??= message
  }
  return Object.keys(fields).length > 0 ? { fields, message: null } : { fields, message: talentProfile.refused }
}

/** The problem with a picked CV, or null. */
export function cvProblem(file) {
  if (!CV_TYPES.includes(file.type)) return errors.cvType
  if (file.size > CV_MAX_BYTES) return errors.cvTooLarge
  return null
}

/** Saves a section and returns the profile. A CV section with no change sends nothing. */
export async function saveSection(profile, sectionId, draft) {
  if (sectionId === 'cv') {
    if (draft.file) return (await sendFile(CV_API, draft.file, { method: 'PUT' })).profile
    if (draft.remove) return (await sendJson(CV_API, undefined, { method: 'DELETE' })).profile
    return profile
  }
  return (await sendJson(PROFILE_API, sectionBody(sectionId, draft), { method: 'PATCH' })).profile
}

/** What one open draft changes in the preview: only what would save as typed. */
function previewChanges(sectionId, draft, profile) {
  switch (sectionId) {
    case 'basics':
      return { name: tidy(draft.name) || profile.name, headline: tidy(draft.headline) }
    case 'about':
      return { about: draft.about.trim() }
    case 'experience':
      return {
        experience: newestFirst(
          sectionBody('experience', draft).experience.filter(
            (item) => tidy(item.title) && tidy(item.organization) && item.start && (item.current || item.end),
          ),
        ).map((item) => ({ ...item, title: tidy(item.title), organization: tidy(item.organization), summary: item.summary.trim() })),
      }
    case 'education':
      return {
        education: latestFirst(
          sectionBody('education', draft)
            .education.filter((item) => tidy(item.institution) && tidy(item.qualification))
            .map((item) => ({
              institution: tidy(item.institution),
              qualification: tidy(item.qualification),
              year: Number.isInteger(item.year) && item.year >= EARLIEST_YEAR ? item.year : null,
            })),
        ),
      }
    case 'skills':
      return {
        skills: draft.skills,
        languages: draft.languages.filter((row) => tidy(row.name) && row.level).map((row) => ({ name: tidy(row.name), level: row.level })),
      }
    case 'looking':
      return { intents: draft.intents, causes: draft.causes }
    case 'availability': {
      const hours = Number(draft.hours.trim())
      const hoursPerWeek = /^\d{1,2}$/.test(draft.hours.trim()) && hours >= 1 && hours <= 60 ? hours : null
      return {
        availability: { hoursPerWeek, modes: draft.modes },
        location: { city: tidy(draft.city), state: draft.state },
      }
    }
    case 'cv':
      if (draft.file) return { cv: { name: draft.file.name, size: draft.file.size, pending: true } }
      return draft.remove ? { cv: null } : {}
    case 'links':
      return {
        links: draft.links
          .map((row) => ({ label: tidy(row.label), url: websiteLink(row.url) }))
          .filter((item) => item.label && item.url),
      }
    default:
      return {}
  }
}

/**
 * The profile as the preview shows it: the saved profile with each open section's draft laid
 * over it, so the preview follows what is typed. drafts: { [sectionId]: draft }.
 */
export function previewOf(profile, drafts = {}) {
  return Object.entries(drafts).reduce(
    (view, [sectionId, draft]) => (draft ? { ...view, ...previewChanges(sectionId, draft, profile) } : view),
    profile,
  )
}

const monthFormat = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

/** "Apr 2021" for "2021-04". */
export function monthLabel(value) {
  const [year, month] = value.split('-').map(Number)
  return monthFormat.format(new Date(year, month - 1, 1))
}

/** "Apr 2021 – Present" or "Jun 2018 – Mar 2021". */
export function periodText(item) {
  return `${monthLabel(item.start)} – ${item.current || !item.end ? talentProfile.present : monthLabel(item.end)}`
}

/** "3 Dec 2026" for an ISO date. */
export function dayLabel(iso) {
  return dayFormat.format(new Date(iso))
}

const listFormat = new Intl.ListFormat('en-IN', { style: 'long', type: 'conjunction' })
const INTENTS = onboarding.steps[0].options

/** "Paid roles and Volunteering", in the order onboarding lists them. */
export function intentNames(intents = []) {
  return listFormat.format(INTENTS.filter((option) => intents.includes(option.value)).map((option) => option.label))
}

/** "Marathi (native), English (fluent)" */
export function languageNames(languages = []) {
  const levels = talentProfile.sections.skills.levelShort
  return languages.map((language) => `${language.name} (${levels[language.level] ?? language.level})`).join(', ')
}
