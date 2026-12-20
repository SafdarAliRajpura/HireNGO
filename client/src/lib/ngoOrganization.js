import { categories } from '../data/categories.js'
import { ngoOnboarding } from '../data/ngoOnboarding.js'
import { requestProblem } from './account.js'
import { sendFile, sendJson } from './api.js'

// The organization that NGO onboarding makes (/api/v1/me/organization and /api/v1/orgs), and the
// checks its steps run before sending. The server has the final say on every rule; these limits
// match server/src/constants/organizations.js and files.js.

export const MY_ORGANIZATION_API = '/me/organization'
export const ORGS_API = '/orgs'
// Where an NGO sends and follows its verification, after onboarding.
export const ORG_VERIFICATION_PATH = '/org/verification'

export const ORG_NAME_MIN_LENGTH = 2
export const ORG_NAME_MAX_LENGTH = 120
export const ORG_DESCRIPTION_MAX_LENGTH = 1000
export const ORG_CAUSES_MAX = 4
export const CITY_MAX_LENGTH = 80
export const FOUNDED_YEAR_MIN = 1800
export const REGISTRATION_NUMBER_MAX_LENGTH = 60
export const DARPAN_ID_PATTERN = /^[A-Z]{2}\/\d{4}\/\d{7}$/
export const DOCUMENT_KINDS = ['registration', '12a', '12ab', '80g', 'csr1', 'fcra', 'other']
export const MAX_DOCUMENTS = 8
// Verification details can change only before they are submitted, or after a rejection.
export const EDITABLE_VERIFICATION = ['unsubmitted', 'rejected']
// Members who may change the organization; recruiters may not.
export const ORG_ADMIN_ROLES = ['owner', 'admin']

const MB = 1024 * 1024
export const LOGO_MAX_BYTES = 1 * MB
export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
export const DOCUMENT_MAX_BYTES = 10 * MB
export const DOCUMENT_TYPES = ['application/pdf', 'image/png', 'image/jpeg']

const [organizationCopy, verificationCopy] = ngoOnboarding.steps
const orgErrors = organizationCopy.errors
const verificationErrors = verificationCopy.errors

// Deliberately simple: something@something.tld, with no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^\+?[\d\s()-]+$/
const CAUSE_ORDER = categories.map((category) => category.id)

// The organization step keeps every field as the text of its input.
export const EMPTY_ORG_DRAFT = {
  name: '',
  legalType: '',
  causes: [],
  description: '',
  website: '',
  city: '',
  state: '',
  foundedYear: '',
  email: '',
  phone: '',
}

/** The organization step's draft for an organization from the API (or the empty one). */
export function orgDraftFrom(org) {
  if (!org) return EMPTY_ORG_DRAFT
  return {
    name: org.name ?? '',
    legalType: org.legalType ?? '',
    causes: CAUSE_ORDER.filter((id) => org.causes?.includes(id)),
    description: org.description ?? '',
    website: org.website ?? '',
    city: org.city ?? '',
    state: org.state ?? '',
    foundedYear: org.foundedYear ? String(org.foundedYear) : '',
    email: org.email ?? '',
    phone: org.phone ?? '',
  }
}

/** The body for POST /orgs or PATCH /orgs/:orgId from the draft. */
export function orgBody(draft) {
  const year = draft.foundedYear.trim()
  return {
    name: draft.name,
    legalType: draft.legalType,
    causes: draft.causes,
    description: draft.description,
    website: draft.website.trim() || null,
    city: draft.city,
    state: draft.state,
    foundedYear: year ? Number(year) : null,
    email: draft.email,
    phone: draft.phone,
  }
}

const tidy = (value) => value.trim().replace(/\s+/g, ' ')

function websiteProblem(value) {
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`)
    if (['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.')) return null
  } catch {
    // Reported below.
  }
  return orgErrors.websiteInvalid
}

/** Checks the organization step. Returns a message for each field with a problem. */
export function validateOrganization(draft, now = new Date()) {
  const errors = {}
  const name = tidy(draft.name)
  if (name.length < ORG_NAME_MIN_LENGTH) errors.name = orgErrors.nameMissing
  else if (name.length > ORG_NAME_MAX_LENGTH) errors.name = orgErrors.nameTooLong
  if (!draft.legalType) errors.legalType = orgErrors.legalTypeMissing
  if (draft.causes.length === 0) errors.causes = orgErrors.causesMissing
  else if (draft.causes.length > ORG_CAUSES_MAX) errors.causes = orgErrors.causesTooMany
  const description = draft.description.trim()
  if (!description) errors.description = orgErrors.descriptionMissing
  else if ([...description].length > ORG_DESCRIPTION_MAX_LENGTH) errors.description = orgErrors.descriptionTooLong
  const website = websiteProblem(draft.website)
  if (website) errors.website = website
  const city = tidy(draft.city)
  if (!city) errors.city = orgErrors.cityMissing
  else if (city.length > CITY_MAX_LENGTH) errors.city = orgErrors.cityTooLong
  if (!draft.state) errors.state = orgErrors.stateMissing
  const year = draft.foundedYear.trim()
  if (year && (!/^\d{4}$/.test(year) || Number(year) < FOUNDED_YEAR_MIN || Number(year) > now.getFullYear())) {
    errors.foundedYear = orgErrors.foundedYearInvalid(now.getFullYear())
  }
  const email = draft.email.trim()
  if (!email) errors.email = orgErrors.emailMissing
  else if (!EMAIL_PATTERN.test(email)) errors.email = orgErrors.emailInvalid
  const phone = draft.phone.trim()
  const digits = phone.replace(/\D/g, '').length
  if (!phone) errors.phone = orgErrors.phoneMissing
  else if (!PHONE_PATTERN.test(phone) || digits < 10 || digits > 13) errors.phone = orgErrors.phoneInvalid
  return errors
}

/** The problem with a picked logo, or null. */
export function logoProblem(file) {
  if (!LOGO_TYPES.includes(file.type)) return orgErrors.logoType
  if (file.size > LOGO_MAX_BYTES) return orgErrors.logoTooLarge
  return null
}

/** The problem with a picked verification document, or null. */
export function documentProblem(file) {
  if (!DOCUMENT_TYPES.includes(file.type)) return verificationErrors.documentType
  if (file.size > DOCUMENT_MAX_BYTES) return verificationErrors.documentTooLarge
  return null
}

/** "mh / 2019 / 0123456" as the server reads it: "MH/2019/0123456". */
export function normalizeDarpanId(value) {
  return value.replace(/\s+/g, '').toUpperCase()
}

/**
 * Checks the verification step. Saving needs only well-formed values; submitting also needs
 * the Darpan ID, the registration number and the registration certificate.
 */
export function validateVerification({ darpanId, registrationNumber, documents }, { submitting = false } = {}) {
  const errors = {}
  const darpan = normalizeDarpanId(darpanId)
  if (darpan && !DARPAN_ID_PATTERN.test(darpan)) errors.darpanId = verificationErrors.darpanIdInvalid
  else if (!darpan && submitting) errors.darpanId = verificationErrors.darpanIdMissing
  const registration = tidy(registrationNumber)
  if (registration.length > REGISTRATION_NUMBER_MAX_LENGTH) errors.registrationNumber = verificationErrors.registrationNumberTooLong
  else if (!registration && submitting) errors.registrationNumber = verificationErrors.registrationNumberMissing
  if (submitting && !documents.some((document) => document.kind === 'registration')) {
    errors.documents = verificationErrors.documentsMissing
  }
  return errors
}

// Codes whose message from the server is written for people, so it is shown as it is.
const SHOWN_AS_SENT = [
  'ALREADY_IN_ORGANIZATION',
  'VERIFICATION_LOCKED',
  'TOO_MANY_DOCUMENTS',
  'FILE_TOO_LARGE',
  'UNSUPPORTED_FILE_TYPE',
  'FILE_MISSING',
  'STORAGE_OFF',
  'STORAGE_FAILED',
  'ORGANIZATION_NOT_ACTIVE',
  'FORBIDDEN',
]

/**
 * Turns a failed request (an ApiError) into { fields, message }: fields holds messages for the
 * given step fields, message one for the step as a whole (or null).
 */
export function requestFailure(error, stepFields) {
  if (error.code === 'VALIDATION_FAILED' && error.fields) {
    const fields = Object.fromEntries(Object.entries(error.fields).filter(([field]) => stepFields.includes(field)))
    return Object.keys(fields).length > 0 ? { fields, message: null } : { fields, message: ngoOnboarding.refused }
  }
  if (SHOWN_AS_SENT.includes(error.code)) return { fields: {}, message: error.message }
  return { fields: {}, message: requestProblem(error) }
}

/** "240 KB", "1.4 MB" */
export function formatBytes(bytes) {
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / MB).toFixed(1)} MB`
}

const orgPath = (org, rest = '') => `${ORGS_API}/${org.id}${rest}`

/** Creates the organization (no org yet) or saves the step's fields, and returns it. */
export async function saveOrganization(org, draft) {
  const body = orgBody(draft)
  const reply = org ? await sendJson(orgPath(org), body, { method: 'PATCH' }) : await sendJson(ORGS_API, body)
  return reply.organization
}

export async function uploadLogo(org, file) {
  return (await sendFile(orgPath(org, '/logo'), file, { method: 'PUT' })).organization
}

export async function removeLogo(org) {
  return (await sendJson(orgPath(org, '/logo'), undefined, { method: 'DELETE' })).organization
}

export async function saveVerification(org, { darpanId, registrationNumber }) {
  const body = { darpanId: normalizeDarpanId(darpanId), registrationNumber }
  return (await sendJson(orgPath(org, '/verification'), body, { method: 'PUT' })).organization
}

export async function submitVerification(org) {
  return (await sendJson(orgPath(org, '/verification/submit'))).organization
}

export async function uploadDocument(org, kind, file) {
  return (await sendFile(orgPath(org, `/verification/documents?kind=${encodeURIComponent(kind)}`), file)).organization
}

export async function removeDocument(org, fileId) {
  return (await sendJson(orgPath(org, `/verification/documents/${fileId}`), undefined, { method: 'DELETE' })).organization
}

/** A link that opens a file the person may see (the API redirects to a five-minute link). */
export function fileUrl(fileId) {
  return `/api/v1/files/${encodeURIComponent(fileId)}/open`
}

/**
 * The step to open first: the one named in ?step= (as the NGO home's links do), else the first.
 * Without an organization yet, always the first, which makes it.
 */
export function ngoStartingStep(stepId, hasOrganization) {
  if (!hasOrganization) return 0
  return Math.max(0, ngoOnboarding.steps.findIndex((step) => step.id === stepId))
}

/**
 * The document to offer for the next upload: the registration certificate first, then each
 * certificate not sent yet, then "other".
 */
export function nextDocumentKind(documents) {
  const sent = new Set(documents.map((item) => item.kind))
  return DOCUMENT_KINDS.find((kind) => kind === 'other' || !sent.has(kind))
}
