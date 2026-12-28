import { MAX_DOCUMENTS } from '../constants/files.js'
import { DARPAN_ID_PATTERN, SOCIAL_NETWORK_IDS } from '../constants/organizations.js'
import File from '../models/File.js'
import Membership from '../models/Membership.js'
import Organization from '../models/Organization.js'
import { FILE_FIELDS, fileView, removeFile, storeUpload } from '../services/files.js'
import { syncOrganizationName } from '../services/roleListing.js'
import httpError from '../utils/httpError.js'
import slugify from '../utils/slugify.js'
import { validationError } from '../utils/validation.js'
import { darpanIdMessage } from '../validation/organization.schemas.js'

// Verification details can change only before they are submitted, or after a rejection.
const EDITABLE = ['unsubmitted', 'rejected']

/**
 * The organization as its members see it. The contact email and phone are for HireNGO staff,
 * which members may see and change; possible duplicates and the reviewer stay out.
 */
function organizationView(org) {
  const verification = org.verification ?? {}
  return {
    id: String(org._id),
    name: org.name,
    slug: org.slug,
    legalType: org.legalType,
    description: org.description,
    mission: org.mission ?? '',
    impact: (org.impact ?? []).map(({ value, label }) => ({ value, label })),
    statesServed: org.statesServed ?? [],
    website: org.website ?? '',
    social: Object.fromEntries(SOCIAL_NETWORK_IDS.map((network) => [network, org.social?.[network] ?? ''])),
    email: org.email,
    phone: org.phone,
    city: org.city,
    state: org.state,
    foundedYear: org.foundedYear ?? null,
    causes: org.causes ?? [],
    sdgs: org.sdgs ?? [],
    logo: fileView(org.logo),
    status: org.status,
    verification: {
      status: verification.status ?? 'unsubmitted',
      darpanId: verification.darpanId ?? '',
      registrationNumber: verification.registrationNumber ?? '',
      documents: (verification.documents ?? [])
        .filter((document) => document.file?._id)
        .map((document) => ({ kind: document.kind, file: fileView(document.file) })),
      submittedAt: verification.submittedAt ?? null,
      reviewedAt: verification.reviewedAt ?? null,
      reasonCode: verification.reasonCode ?? null,
      reason: verification.reason ?? null,
    },
    badges: org.badges ?? [],
    createdAt: org.createdAt,
  }
}

async function loadView(orgId) {
  const org = await Organization.findById(orgId)
    .populate('logo', FILE_FIELDS)
    .populate('verification.documents.file', FILE_FIELDS)
    .lean()
  return organizationView(org)
}

/** Sends { organization, role }, never cached. */
async function send(res, orgId, role, status = 200) {
  res.set('Cache-Control', 'no-store')
  res.status(status).json({ organization: await loadView(orgId), role })
}

/** "Seva Trust" gives seva-trust, or seva-trust-2 when that is taken. */
async function freeSlug(name) {
  const base = slugify(name).slice(0, 80).replace(/-+$/, '') || 'ngo'
  for (let n = 1; n < 50; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`
    if (!(await Organization.exists({ slug }))) return slug
  }
  return `${base}-${Date.now().toString(36)}`
}

function assertEditable(org) {
  if (!EDITABLE.includes(org.verification?.status ?? 'unsubmitted')) {
    throw httpError(409, 'Your verification details are with our team, so they cannot change now.', {
      code: 'VERIFICATION_LOCKED',
    })
  }
}

/**
 * GET /api/v1/me/organization (NGO account)
 * Returns { organization, role } for the caller's organization, or both null before NGO
 * onboarding has made one.
 */
export async function getMyOrganization(req, res) {
  const membership = await Membership.findOne({ user: req.user.id }).lean()
  if (!membership) {
    res.set('Cache-Control', 'no-store')
    return res.json({ organization: null, role: null })
  }
  return send(res, membership.organization, membership.role)
}

/**
 * POST /api/v1/orgs (NGO account without an organization)
 * Creates the organization from the body (see organizationBody) with verification `unsubmitted`,
 * makes the caller its Owner and returns 201 { organization, role } (spec N-01).
 */
export async function createOrganization(req, res) {
  if (await Membership.exists({ user: req.user.id })) {
    throw httpError(409, 'You already belong to an organization.', { code: 'ALREADY_IN_ORGANIZATION' })
  }
  const body = req.valid.body
  const org = await Organization.create({ ...body, slug: await freeSlug(body.name), createdBy: req.user.id })
  try {
    await Membership.create({ organization: org._id, user: req.user.id, role: 'owner' })
  } catch (error) {
    await Organization.deleteOne({ _id: org._id })
    if (error?.code === 11000) {
      throw httpError(409, 'You already belong to an organization.', { code: 'ALREADY_IN_ORGANIZATION' })
    }
    throw error
  }
  await send(res, org._id, 'owner', 201)
}

/** GET /api/v1/orgs/:orgId (member): { organization, role }. */
export async function getOrganization(req, res) {
  await send(res, req.organization._id, req.membership.role)
}

/**
 * PATCH /api/v1/orgs/:orgId (owner or admin): changes the profile fields in the body. A new name
 * is copied onto the organization's roles, which search by it.
 */
export async function updateOrganization(req, res) {
  const org = req.organization
  org.set(req.valid.body)
  const renamed = org.isModified('name')
  await org.save()
  if (renamed) await syncOrganizationName(org)
  await send(res, org._id, req.membership.role)
}

/** PUT /api/v1/orgs/:orgId/logo (owner or admin): a PNG, JPG or WebP up to 1 MB replaces the logo. */
export async function putLogo(req, res) {
  const org = req.organization
  const file = await storeUpload(req, { purpose: 'logo', organization: org._id, inline: true })
  const previous = org.logo
  org.logo = file._id
  try {
    await org.save()
  } catch (error) {
    await removeFile(file)
    throw error
  }
  if (previous) await removeFile(await File.findById(previous))
  await send(res, org._id, req.membership.role)
}

/** DELETE /api/v1/orgs/:orgId/logo (owner or admin) */
export async function deleteLogo(req, res) {
  const org = req.organization
  const previous = org.logo
  if (previous) {
    org.logo = null
    await org.save()
    await removeFile(await File.findById(previous))
  }
  await send(res, org._id, req.membership.role)
}

/**
 * PUT /api/v1/orgs/:orgId/verification (owner or admin)
 * Saves the Darpan ID and registration number as a draft. 409 VERIFICATION_LOCKED once submitted.
 */
export async function saveVerification(req, res) {
  const org = req.organization
  assertEditable(org)
  org.verification.darpanId = req.valid.body.darpanId
  org.verification.registrationNumber = req.valid.body.registrationNumber
  await org.save()
  await send(res, org._id, req.membership.role)
}

/**
 * POST /api/v1/orgs/:orgId/verification/documents?kind=registration (owner or admin)
 * Adds a PDF, JPG or PNG of up to 10 MB, at most eight in all, and returns 201 { organization, role }.
 */
export async function addDocument(req, res) {
  const org = req.organization
  assertEditable(org)
  if (org.verification.documents.length >= MAX_DOCUMENTS) {
    throw httpError(409, `You can upload up to ${MAX_DOCUMENTS} documents. Remove one to add another.`, {
      code: 'TOO_MANY_DOCUMENTS',
    })
  }
  const file = await storeUpload(req, { purpose: 'verification', organization: org._id })
  org.verification.documents.push({ kind: req.valid.query.kind, file: file._id })
  try {
    await org.save()
  } catch (error) {
    await removeFile(file)
    throw error
  }
  await send(res, org._id, req.membership.role, 201)
}

/** DELETE /api/v1/orgs/:orgId/verification/documents/:fileId (owner or admin) */
export async function removeDocument(req, res) {
  const org = req.organization
  assertEditable(org)
  const index = org.verification.documents.findIndex((document) => String(document.file) === req.params.fileId)
  if (index === -1) throw httpError(404, 'No such document.')
  const [document] = org.verification.documents.splice(index, 1)
  await org.save()
  await removeFile(await File.findById(document.file))
  await send(res, org._id, req.membership.role)
}

/**
 * POST /api/v1/orgs/:orgId/verification/submit (owner or admin)
 * Needs a Darpan ID, a registration number and the registration certificate. Moves verification
 * to `pending`. Other organizations with the same Darpan ID or registration number are noted for
 * the moderator, and the NGO is not told (spec N-03).
 */
export async function submitVerification(req, res) {
  const org = req.organization
  assertEditable(org)
  const verification = org.verification

  const fields = {}
  if (!verification.darpanId) fields.darpanId = 'Enter your NGO Darpan ID.'
  else if (!DARPAN_ID_PATTERN.test(verification.darpanId)) fields.darpanId = darpanIdMessage
  if (!verification.registrationNumber) fields.registrationNumber = 'Enter your registration number.'
  if (!verification.documents.some((document) => document.kind === 'registration')) {
    fields.documents = 'Upload your registration certificate.'
  }
  if (Object.keys(fields).length > 0) throw validationError(fields)

  const duplicates = await Organization.find(
    {
      _id: { $ne: org._id },
      $or: [
        { 'verification.darpanId': verification.darpanId },
        { 'verification.registrationNumber': verification.registrationNumber },
      ],
    },
    '_id',
  ).lean()

  verification.status = 'pending'
  verification.submittedAt = new Date()
  verification.reasonCode = null
  verification.reason = null
  verification.possibleDuplicates = duplicates.map((duplicate) => duplicate._id)
  await org.save()
  await send(res, org._id, req.membership.role)
}
