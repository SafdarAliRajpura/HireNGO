import mongoose from 'mongoose'
import { appUrl } from '../config/appUrl.js'
import { DECIDING_STAFF_ROLES } from '../constants/accounts.js'
import { DARPAN_ID_PATTERN, ORG_ADMIN_ROLES } from '../constants/organizations.js'
import {
  BADGE_DOCUMENTS,
  DECISION_ACTIONS,
  FREE_EMAIL_DOMAINS,
  REVIEW_PAGE_SIZE,
  REVIEW_QUEUES,
} from '../constants/verification.js'
import * as emails from '../emails/verification.js'
import AuditLog from '../models/AuditLog.js'
import Membership from '../models/Membership.js'
import Organization from '../models/Organization.js'
import { recordAudit, usersById } from '../services/audit.js'
import { FILE_FIELDS, fileView } from '../services/files.js'
import { sendEmail } from '../services/mailer.js'
import { syncListing } from '../services/roleListing.js'
import httpError from '../utils/httpError.js'
import { validationError } from '../utils/validation.js'

// The staff review of NGO verifications (docs/MVP_SPEC.md, C3 and 8.9).

const DECISIONS = Object.fromEntries(Object.entries(DECISION_ACTIONS).map(([decision, action]) => [action, decision]))
const BADGE_NAMES = { '12a': '12A', '80g': '80G', csr1: 'CSR-1', fcra: 'FCRA' }

const noSuchOrganization = () => httpError(404, 'No such organization.')

function orgIdFrom(req) {
  if (!mongoose.isValidObjectId(req.params.orgId)) throw noSuchOrganization()
  return req.params.orgId
}

/** "www.Seva.org" gives "seva.org". */
const bareHost = (host) => host.toLowerCase().replace(/^www\./, '')

/**
 * Whether the contact email is on the NGO's own website: 'match', 'mismatch' (a different domain,
 * or a free email service) or 'no-website' when there is nothing to compare with.
 */
export function emailDomainCheck(email, website) {
  const domain = email?.split('@')[1]?.toLowerCase() || null
  let host = null
  try {
    host = website ? bareHost(new URL(website).hostname) : null
  } catch {
    host = null
  }
  if (!host) return { result: 'no-website', domain, host: null }
  const matches = Boolean(domain) && !FREE_EMAIL_DOMAINS.includes(domain) && (domain === host || domain.endsWith(`.${host}`))
  return { result: matches ? 'match' : 'mismatch', domain, host }
}

/**
 * Other organizations with the same Darpan ID or registration number as each of orgs, as a Map
 * from the organization's id to [{ id, name, status, matches }], where matches names the fields
 * they share.
 */
async function duplicatesOf(orgs) {
  const darpanIds = orgs.map((org) => org.verification?.darpanId).filter(Boolean)
  const registrationNumbers = orgs.map((org) => org.verification?.registrationNumber).filter(Boolean)
  const found = new Map(orgs.map((org) => [String(org._id), []]))
  if (darpanIds.length === 0 && registrationNumbers.length === 0) return found

  const others = await Organization.find(
    {
      $or: [
        { 'verification.darpanId': { $in: darpanIds } },
        { 'verification.registrationNumber': { $in: registrationNumbers } },
      ],
    },
    'name verification.status verification.darpanId verification.registrationNumber',
  ).lean()

  for (const org of orgs) {
    const { darpanId, registrationNumber } = org.verification ?? {}
    for (const other of others) {
      if (other._id.equals(org._id)) continue
      const matches = []
      if (darpanId && other.verification?.darpanId === darpanId) matches.push('darpanId')
      if (registrationNumber && other.verification?.registrationNumber === registrationNumber) matches.push('registrationNumber')
      if (matches.length > 0) {
        found.get(String(org._id)).push({ id: String(other._id), name: other.name, status: other.verification?.status, matches })
      }
    }
  }
  return found
}

/** The automatic checks a moderator sees (C3): the Darpan ID's format, duplicates and the email domain. */
function checksFor(org, duplicates) {
  return {
    darpanId: DARPAN_ID_PATTERN.test(org.verification?.darpanId ?? '') ? 'ok' : 'bad',
    duplicates,
    emailDomain: emailDomainCheck(org.email, org.website),
  }
}

/** One organization in a queue. */
function queueItem(org, duplicates) {
  const verification = org.verification ?? {}
  const checks = checksFor(org, duplicates)
  return {
    id: String(org._id),
    name: org.name,
    city: org.city,
    state: org.state,
    legalType: org.legalType,
    causes: org.causes ?? [],
    logo: fileView(org.logo),
    status: verification.status,
    submittedAt: verification.submittedAt ?? null,
    reviewedAt: verification.reviewedAt ?? null,
    documents: (verification.documents ?? []).length,
    badges: org.badges ?? [],
    checks: { darpanId: checks.darpanId, duplicates: duplicates.length, emailDomain: checks.emailDomain.result },
  }
}

// An organization its owner has closed waits for no decision, so it leaves the pending queue.
const NOT_CLOSED_IF_PENDING = { $or: [{ 'verification.status': { $ne: 'pending' } }, { status: { $ne: 'closed' } }] }

/**
 * GET /api/v1/admin/verifications?status=pending&page=1 (staff)
 * Pending organizations oldest first (leaving out closed ones); verified and rejected ones latest
 * decision first. Returns { items, total, page, pages, limit, counts }, where counts has the
 * size of each queue.
 */
export async function listVerifications(req, res) {
  const status = req.valid.query.status ?? 'pending'
  const page = req.valid.query.page ?? 1
  const filter = { 'verification.status': status, ...NOT_CLOSED_IF_PENDING }
  const sort =
    status === 'pending'
      ? { 'verification.submittedAt': 1, _id: 1 }
      : { 'verification.reviewedAt': -1, _id: -1 }

  const [orgs, total, grouped] = await Promise.all([
    Organization.find(filter)
      .sort(sort)
      .skip((page - 1) * REVIEW_PAGE_SIZE)
      .limit(REVIEW_PAGE_SIZE)
      .populate('logo', FILE_FIELDS)
      .lean(),
    Organization.countDocuments(filter),
    Organization.aggregate([
      { $match: { 'verification.status': { $in: REVIEW_QUEUES }, ...NOT_CLOSED_IF_PENDING } },
      { $group: { _id: '$verification.status', count: { $sum: 1 } } },
    ]),
  ])
  const duplicates = await duplicatesOf(orgs)
  const counts = Object.fromEntries(REVIEW_QUEUES.map((queue) => [queue, grouped.find((group) => group._id === queue)?.count ?? 0]))

  res.set('Cache-Control', 'no-store')
  res.json({
    items: orgs.map((org) => queueItem(org, duplicates.get(String(org._id)))),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / REVIEW_PAGE_SIZE)),
    limit: REVIEW_PAGE_SIZE,
    counts,
  })
}

/** An earlier decision on the organization, from its audit entry. */
function historyItem(entry, names) {
  const data = entry.data ?? {}
  return {
    decision: DECISIONS[entry.action],
    at: entry.at,
    by: names.get(String(entry.actor))?.name ?? null,
    badges: data.after?.badges ?? [],
    reason: data.reason ?? null,
    note: data.note ?? null,
  }
}

/** Everything the review page shows for one organization. */
async function reviewView(orgId, user) {
  const org = await Organization.findById(orgId)
    .populate('logo', FILE_FIELDS)
    .populate('verification.documents.file', FILE_FIELDS)
    .lean()
  if (!org) throw noSuchOrganization()

  const verification = org.verification ?? {}
  const [duplicates, owner, entries] = await Promise.all([
    duplicatesOf([org]),
    Membership.findOne({ organization: org._id, role: 'owner' }).lean(),
    AuditLog.find({ 'target.id': org._id, action: { $in: Object.values(DECISION_ACTIONS) } })
      .sort({ at: -1 })
      .limit(20)
      .lean(),
  ])
  const names = await usersById([owner?.user, verification.reviewedBy, ...entries.map((entry) => entry.actor)])
  const ownerAccount = owner ? names.get(String(owner.user)) : null

  return {
    organization: {
      id: String(org._id),
      name: org.name,
      slug: org.slug,
      legalType: org.legalType,
      description: org.description,
      mission: org.mission ?? '',
      website: org.website ?? '',
      email: org.email,
      phone: org.phone,
      city: org.city,
      state: org.state,
      foundedYear: org.foundedYear ?? null,
      causes: org.causes ?? [],
      logo: fileView(org.logo),
      status: org.status,
      badges: org.badges ?? [],
      createdAt: org.createdAt,
    },
    owner: ownerAccount ? { name: ownerAccount.name, email: ownerAccount.email } : null,
    verification: {
      status: verification.status ?? 'unsubmitted',
      darpanId: verification.darpanId ?? '',
      registrationNumber: verification.registrationNumber ?? '',
      documents: (verification.documents ?? [])
        .filter((document) => document.file?._id)
        .map((document) => ({ kind: document.kind, file: fileView(document.file) })),
      submittedAt: verification.submittedAt ?? null,
      reviewedAt: verification.reviewedAt ?? null,
      reviewedBy: verification.reviewedBy ? (names.get(String(verification.reviewedBy))?.name ?? null) : null,
      reasonCode: verification.reasonCode ?? null,
      reason: verification.reason ?? null,
    },
    checks: checksFor(org, duplicates.get(String(org._id))),
    history: entries.map((entry) => historyItem(entry, names)),
    canDecide: DECIDING_STAFF_ROLES.includes(user.staffRole),
  }
}

/** GET /api/v1/admin/verifications/:orgId (staff): the details, documents, checks and earlier decisions. */
export async function getVerification(req, res) {
  const view = await reviewView(orgIdFrom(req), req.user)
  res.set('Cache-Control', 'no-store')
  res.json(view)
}

const snapshot = (org) => ({
  status: org.verification.status,
  badges: [...(org.badges ?? [])],
  reasonCode: org.verification.reasonCode ?? null,
})

/** Emails the organization's owner and admins. A failure is logged by the mailer, never thrown. */
async function tellTeam(org, build) {
  const members = await Membership.find({ organization: org._id, role: { $in: ORG_ADMIN_ROLES } }).lean()
  const people = await usersById(members.map((member) => member.user))
  const site = appUrl()
  await Promise.allSettled([...people.values()].map((user) => sendEmail(build({ user, org, appUrl: site }))))
}

// Why a decision cannot be made, by the decision, when the organization is in another state.
const NOT_NOW = {
  approve: 'This organization is not waiting for review any more. Reload to see where it stands.',
  reject: 'This organization is not waiting for review any more. Reload to see where it stands.',
  revoke: 'Only a verified organization can have its verification revoked. Reload to see where it stands.',
}

/**
 * Makes a decision in one transaction with its audit entry: the organization must be in one of
 * the `from` states, apply() changes it, and extra goes into the entry's data. The owner and
 * admins are then emailed, and the response is the review page's view.
 */
async function decide(req, res, { decision, from, apply, extra = {}, email }) {
  const orgId = orgIdFrom(req)
  let decided = null
  await mongoose.connection.transaction(async (session) => {
    const org = await Organization.findById(orgId).session(session)
    if (!org) throw noSuchOrganization()
    if (org.status === 'closed') {
      throw httpError(409, 'Its owner has closed this organization, so it needs no decision.', { code: 'ORGANIZATION_CLOSED' })
    }
    if (!from.includes(org.verification.status)) {
      throw httpError(409, NOT_NOW[decision], { code: 'VERIFICATION_CHANGED' })
    }
    const before = snapshot(org)
    apply(org)
    org.verification.reviewedAt = new Date()
    org.verification.reviewedBy = req.user.id
    await org.save({ session })
    // Approval lists its open roles; a revocation takes them out of the listing.
    await syncListing(org, { session })
    await recordAudit(
      req,
      {
        action: DECISION_ACTIONS[decision],
        target: { kind: 'organization', id: org._id },
        data: { before, after: snapshot(org), ...extra },
      },
      { session },
    )
    decided = org
  })

  await tellTeam(decided, email)
  const view = await reviewView(decided._id, req.user)
  res.set('Cache-Control', 'no-store')
  res.json(view)
}

/**
 * POST /api/v1/admin/verifications/:orgId/approve (moderator) { badges }
 * A pending organization becomes verified with the badges chosen. Each badge needs its
 * certificate among the documents sent (12A takes the 12A or the 12AB certificate).
 */
export async function approveVerification(req, res) {
  const { badges } = req.valid.body
  await decide(req, res, {
    decision: 'approve',
    from: ['pending'],
    apply(org) {
      const kinds = new Set(org.verification.documents.map((document) => document.kind))
      const unbacked = badges.filter((badge) => !BADGE_DOCUMENTS[badge].some((kind) => kinds.has(kind)))
      if (unbacked.length > 0) {
        const names = unbacked.map((badge) => BADGE_NAMES[badge]).join(', ')
        throw validationError({ badges: `The NGO did not send the certificate for: ${names}.` })
      }
      org.verification.status = 'verified'
      org.verification.reasonCode = null
      org.verification.reason = null
      org.badges = badges
    },
    email: emails.verificationApproved,
  })
}

/** The reason and note for a rejection or a revocation. */
function withReason(req, status) {
  const { reason, note } = req.valid.body
  return {
    extra: { reason, note },
    apply(org) {
      org.verification.status = status
      org.verification.reasonCode = reason
      org.verification.reason = note
      org.badges = []
    },
  }
}

/** POST /api/v1/admin/verifications/:orgId/reject (moderator) { reason, note }: pending to rejected. */
export async function rejectVerification(req, res) {
  await decide(req, res, {
    decision: 'reject',
    from: ['pending'],
    ...withReason(req, 'rejected'),
    email: emails.verificationRejected,
  })
}

/**
 * POST /api/v1/admin/verifications/:orgId/revoke (moderator) { reason, note }
 * A verified organization loses its verification and badges, and the NGO is told why.
 */
export async function revokeVerification(req, res) {
  await decide(req, res, {
    decision: 'revoke',
    from: ['verified'],
    ...withReason(req, 'rejected'),
    email: emails.verificationRevoked,
  })
}
