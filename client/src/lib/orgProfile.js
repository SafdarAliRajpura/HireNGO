import { orgProfile } from '../data/orgProfile.js'
import { indianStates } from '../data/places.js'
import { sendJson } from './api.js'
import { sortSdgs } from './sdgs.js'
import {
  ORGS_API,
  ORG_VERIFICATION_PATH,
  orgDraftFrom,
  removeLogo,
  requestFailure,
  uploadLogo,
  validateOrganization,
} from './ngoOrganization.js'

// The NGO profile editor at /org/profile: its sections, the draft each one edits, the checks
// they run before saving, and the preview built from the saved profile and the open drafts.
// The server has the final say; these limits match server/src/constants/organizations.js.

export const ORG_PROFILE_PATH = '/org/profile'
export const VERIFICATION_STEP_PATH = ORG_VERIFICATION_PATH

export const ORG_MISSION_MAX_LENGTH = 160
export const IMPACT_MAX = 4
export const IMPACT_VALUE_MAX_LENGTH = 12
export const IMPACT_LABEL_MAX_LENGTH = 40
// Each social page must be on its network's own site (www. or m. in front is fine).
export const SOCIAL_NETWORKS = {
  facebook: ['facebook.com', 'fb.com'],
  instagram: ['instagram.com'],
  linkedin: ['linkedin.com'],
  x: ['x.com', 'twitter.com'],
  youtube: ['youtube.com', 'youtu.be'],
}
export const SOCIAL_NETWORK_IDS = Object.keys(SOCIAL_NETWORKS)

// The sections in page order, and the profile fields each one changes.
export const PROFILE_SECTIONS = ['basics', 'logo', 'story', 'reach', 'impact', 'links', 'contact']
export const SECTION_FIELDS = {
  basics: ['name', 'legalType', 'city', 'state', 'foundedYear'],
  logo: ['logo'],
  story: ['mission', 'description'],
  reach: ['causes', 'sdgs', 'statesServed'],
  impact: ['impact'],
  links: ['website', 'social'],
  contact: ['email', 'phone'],
}

const errors = orgProfile.errors
const tidy = (value) => value.trim().replace(/\s+/g, ' ')
const pick = (object, keys) => Object.fromEntries(keys.map((key) => [key, object[key]]))

let lastRowKey = 0

/** A row of the impact list, with a key that stays put while rows are added and removed. */
export function impactRow(value = '', label = '') {
  lastRowKey += 1
  return { key: lastRowKey, value, label }
}

const filled = (row) => Boolean(row.value.trim() || row.label.trim())

/** The draft index of each impact row that will be sent (blank rows are left out). */
function sentIndexes(rows) {
  return rows.flatMap((row, index) => (filled(row) ? [index] : []))
}

/** An address with https:// added when it has no scheme, or null when it is not an http(s) one. */
function webUrl(value) {
  const trimmed = value.trim()
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`)
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url : null
  } catch {
    return null
  }
}

/**
 * The social page as the server will save it, '' for none, or null when it is not a page on
 * that network ("instagram.com/seva" gives "https://instagram.com/seva").
 */
export function socialLink(network, value) {
  if (!value.trim()) return ''
  const url = webUrl(value)
  if (!url || url.pathname === '/') return null
  const host = url.hostname.replace(/^(www|m)\./, '')
  return SOCIAL_NETWORKS[network].some((domain) => host === domain || host.endsWith(`.${domain}`)) ? url.href : null
}

/** The website as the server will save it ('' for none), or null when it is not a web address. */
export function websiteLink(value) {
  if (!value.trim()) return ''
  const url = webUrl(value)
  if (!url) return null
  return url.pathname === '/' && !url.search && !url.hash ? url.origin : url.href
}

/** "https://www.sevashiksha.org/about" shows as "sevashiksha.org/about". */
export function displayUrl(href) {
  try {
    const url = new URL(href)
    const path = url.pathname === '/' ? '' : url.pathname.replace(/\/$/, '')
    return `${url.hostname.replace(/^www\./, '')}${path}`
  } catch {
    return href
  }
}

/** The draft a section edits, from the saved organization. Text fields hold their input's text. */
export function sectionDraft(sectionId, org) {
  const draft = orgDraftFrom(org)
  switch (sectionId) {
    case 'logo':
      return { file: null, remove: false }
    case 'story':
      return { mission: org.mission ?? '', description: org.description ?? '' }
    case 'reach':
      return {
        causes: draft.causes,
        sdgs: sortSdgs(org.sdgs ?? []),
        statesServed: indianStates.filter((state) => org.statesServed?.includes(state)),
      }
    case 'impact':
      return { impact: (org.impact ?? []).map(({ value, label }) => impactRow(value, label)) }
    case 'links':
      return {
        website: org.website ?? '',
        social: Object.fromEntries(SOCIAL_NETWORK_IDS.map((network) => [network, org.social?.[network] ?? ''])),
      }
    default:
      return pick(draft, SECTION_FIELDS[sectionId])
  }
}

/** The PATCH /orgs/:orgId body for a section's draft. */
export function sectionBody(sectionId, draft) {
  switch (sectionId) {
    case 'basics': {
      const year = draft.foundedYear.trim()
      return { ...pick(draft, ['name', 'legalType', 'city', 'state']), foundedYear: year ? Number(year) : null }
    }
    case 'impact':
      return { impact: draft.impact.filter(filled).map(({ value, label }) => ({ value, label })) }
    case 'links':
      return {
        website: draft.website.trim() || null,
        social: Object.fromEntries(SOCIAL_NETWORK_IDS.map((network) => [network, draft.social[network].trim() || null])),
      }
    default:
      return pick(draft, SECTION_FIELDS[sectionId])
  }
}

function impactProblems(rows) {
  const problems = {}
  rows.forEach((row, index) => {
    if (!filled(row)) return
    const value = tidy(row.value)
    const label = tidy(row.label)
    if (!value || !/\d/.test(value)) problems[`impact.${index}.value`] = errors.impactValueMissing
    else if ([...value].length > IMPACT_VALUE_MAX_LENGTH) problems[`impact.${index}.value`] = errors.impactValueTooLong
    if (label.length < 2) problems[`impact.${index}.label`] = errors.impactLabelMissing
    else if ([...label].length > IMPACT_LABEL_MAX_LENGTH) problems[`impact.${index}.label`] = errors.impactLabelTooLong
  })
  return problems
}

/**
 * Checks a section's draft. Returns a message for each field with a problem, keyed as the
 * server keys them: "mission", "impact.0.value", "social.facebook".
 */
export function validateSection(sectionId, draft, org, now = new Date()) {
  if (sectionId === 'logo') return {}
  if (sectionId === 'impact') return impactProblems(draft.impact)

  // The fields onboarding also asks for keep its checks.
  const own = SECTION_FIELDS[sectionId]
  const shared = validateOrganization({ ...orgDraftFrom(org), ...pick(draft, own.filter((field) => field in draft)) }, now)
  const problems = Object.fromEntries(Object.entries(shared).filter(([field]) => own.includes(field)))

  if (sectionId === 'reach' && draft.sdgs.length === 0) problems.sdgs = errors.sdgsMissing
  if (sectionId === 'story' && [...tidy(draft.mission)].length > ORG_MISSION_MAX_LENGTH) {
    problems.mission = errors.missionTooLong
  }
  if (sectionId === 'links') {
    for (const network of SOCIAL_NETWORK_IDS) {
      if (socialLink(network, draft.social[network]) === null) problems[`social.${network}`] = errors.social[network]
    }
  }
  return problems
}

/**
 * Turns a failed save (an ApiError) into { fields, message }, as requestFailure does. Field
 * errors about this section are kept; an impact row's index is moved back past any blank rows,
 * which were not sent.
 */
export function sectionFailure(sectionId, error, draft) {
  if (error.code !== 'VALIDATION_FAILED' || !error.fields) return requestFailure(error, [])
  const own = SECTION_FIELDS[sectionId]
  const fields = {}
  for (const [key, message] of Object.entries(error.fields)) {
    const [field, position, ...rest] = key.split('.')
    if (!own.includes(field)) continue
    if (field === 'impact' && position !== undefined) {
      const index = sentIndexes(draft.impact)[Number(position)]
      fields[index === undefined ? 'impact' : ['impact', index, ...rest].join('.')] = message
    } else {
      fields[key] = message
    }
  }
  return Object.keys(fields).length > 0 ? { fields, message: null } : { fields, message: orgProfile.refused }
}

/** Saves a section and returns the organization. A logo section with no change sends nothing. */
export async function saveSection(org, sectionId, draft) {
  if (sectionId === 'logo') {
    if (draft.file) return uploadLogo(org, draft.file)
    if (draft.remove) return removeLogo(org)
    return org
  }
  const reply = await sendJson(`${ORGS_API}/${org.id}`, sectionBody(sectionId, draft), { method: 'PATCH' })
  return reply.organization
}

/** What one open draft changes in the preview. The logo and the staff contact do not show. */
function previewChanges(sectionId, draft, org) {
  switch (sectionId) {
    case 'basics': {
      const year = draft.foundedYear.trim()
      return {
        name: tidy(draft.name) || org.name,
        legalType: draft.legalType,
        city: tidy(draft.city),
        state: draft.state,
        foundedYear: /^\d{4}$/.test(year) ? Number(year) : null,
      }
    }
    case 'story':
      return { mission: tidy(draft.mission), description: draft.description.trim() }
    case 'reach':
      return { causes: draft.causes, sdgs: draft.sdgs, statesServed: draft.statesServed }
    case 'impact':
      return {
        impact: draft.impact
          .map((row) => ({ value: tidy(row.value), label: tidy(row.label) }))
          .filter((row) => row.value && row.label),
      }
    case 'links':
      return {
        website: websiteLink(draft.website) ?? '',
        social: Object.fromEntries(SOCIAL_NETWORK_IDS.map((network) => [network, socialLink(network, draft.social[network]) ?? ''])),
      }
    default:
      return {}
  }
}

/**
 * The organization as the preview shows it: the saved profile with each open section's draft
 * laid over it, so the preview follows what is typed. drafts: { [sectionId]: draft }.
 */
export function previewOf(org, drafts = {}) {
  return Object.entries(drafts).reduce(
    (view, [sectionId, draft]) => (draft ? { ...view, ...previewChanges(sectionId, draft, org) } : view),
    org,
  )
}
