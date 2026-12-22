import { createHash, randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { appUrl } from '../config/appUrl.js'
import { MEMBER_ROLES, ORG_ADMIN_ROLES } from '../constants/organizations.js'
import {
  INVITE_EMAILS_PER_HOUR,
  INVITE_RESEND_WAIT_SECONDS,
  INVITE_TTL_DAYS,
  TEAM_ACTIONS,
  TEAM_MAX_MEMBERS,
  TEAM_MAX_PENDING_INVITES,
} from '../constants/team.js'
import { teamInvite } from '../emails/team.js'
import AuditLog from '../models/AuditLog.js'
import Invite from '../models/Invite.js'
import Membership from '../models/Membership.js'
import Opportunity from '../models/Opportunity.js'
import Organization from '../models/Organization.js'
import { recordAudit, usersById } from '../services/audit.js'
import { sendEmail } from '../services/mailer.js'
import httpError from '../utils/httpError.js'
import { validationError } from '../utils/validation.js'

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
// Tokens are 32 random bytes in base64url (43 characters); anything much longer is not one.
const TOKEN_MAX_LENGTH = 100

// Open: neither accepted nor revoked. Pending: open and not yet expired.
const OPEN = { acceptedAt: null, revokedAt: null }

const hashToken = (token) => createHash('sha256').update(token).digest('hex')

/** A new invite token for the link, and the hash that is stored. */
function newToken() {
  const token = randomBytes(32).toString('base64url')
  return { token, tokenHash: hashToken(token) }
}

const orgTarget = (org) => ({ kind: 'organization', id: org._id })
const noSuchMember = () => httpError(404, 'No such member.')
const noSuchInvite = () => httpError(404, 'No such invite.')
const inviteNotFound = () => httpError(404, 'This invite link does not work.', { code: 'INVITE_NOT_FOUND' })

function noStore(res) {
  res.set('Cache-Control', 'no-store')
  return res
}

// ---------------------------------------------------------------------------------------------
// Views

/** The team, owner first, then admins and recruiters, each by name. */
async function membersOf(orgId, me) {
  const memberships = await Membership.find({ organization: orgId }).lean()
  const people = await usersById(memberships.map((membership) => membership.user))
  return memberships
    .map((membership) => {
      const person = people.get(String(membership.user)) ?? { name: '', email: '' }
      return {
        userId: String(membership.user),
        name: person.name,
        email: person.email,
        role: membership.role,
        joinedAt: membership.createdAt,
        you: String(membership.user) === String(me),
      }
    })
    .sort((a, b) => MEMBER_ROLES.indexOf(a.role) - MEMBER_ROLES.indexOf(b.role) || a.name.localeCompare(b.name))
}

/** { members, role }: the team, and the caller's role in it now (null once they have left). */
async function teamView(orgId, me) {
  const members = await membersOf(orgId, me)
  return { members, role: members.find((member) => member.you)?.role ?? null }
}

/** The invites still open, newest first, each pending or expired. */
async function invitesOf(orgId) {
  const invites = await Invite.find({ organization: orgId, ...OPEN }).sort({ sentAt: -1 }).lean()
  const people = await usersById(invites.map((invite) => invite.invitedBy))
  const now = new Date()
  return invites.map((invite) => ({
    id: String(invite._id),
    email: invite.email,
    role: invite.role,
    sentAt: invite.sentAt,
    expiresAt: invite.expiresAt,
    status: invite.expiresAt > now ? 'pending' : 'expired',
    invitedBy: people.get(String(invite.invitedBy))?.name ?? '',
  }))
}

// ---------------------------------------------------------------------------------------------
// Checks

/** The member named by :userId in the caller's organization, as a document, or 404. */
async function memberFrom(req) {
  const { userId } = req.params
  if (!mongoose.isValidObjectId(userId)) throw noSuchMember()
  const membership = await Membership.findOne({ organization: req.organization._id, user: userId })
  if (!membership) throw noSuchMember()
  return membership
}

/** The open invite named by :inviteId in the caller's organization, or 404. */
async function openInviteFrom(req) {
  const { inviteId } = req.params
  if (!mongoose.isValidObjectId(inviteId)) throw noSuchInvite()
  const invite = await Invite.findOne({ _id: inviteId, organization: req.organization._id, ...OPEN })
  if (!invite) throw noSuchInvite()
  return invite
}

/** Refuses another invite when the team is full or too many are waiting (spec 6.7). */
async function assertRoom(orgId, now, { except } = {}) {
  const [members, pending] = await Promise.all([
    Membership.countDocuments({ organization: orgId }),
    Invite.countDocuments({ organization: orgId, ...OPEN, expiresAt: { $gt: now }, ...(except && { _id: { $ne: except } }) }),
  ])
  if (members >= TEAM_MAX_MEMBERS) {
    throw httpError(409, `A team can have up to ${TEAM_MAX_MEMBERS} members, and yours is full.`, { code: 'TEAM_FULL' })
  }
  if (pending >= TEAM_MAX_PENDING_INVITES) {
    throw httpError(
      409,
      `Up to ${TEAM_MAX_PENDING_INVITES} invites can wait at once. Withdraw one, or wait for some to be accepted.`,
      { code: 'TOO_MANY_INVITES' },
    )
  }
}

/** Refuses when the organization has sent too many invite emails in the last hour. */
async function assertEmailBudget(orgId, now) {
  const sent = await AuditLog.countDocuments({
    'target.id': orgId,
    action: { $in: [TEAM_ACTIONS.invite, TEAM_ACTIONS.resend] },
    at: { $gt: new Date(now.getTime() - HOUR_MS) },
  })
  if (sent >= INVITE_EMAILS_PER_HOUR) {
    throw httpError(429, 'Your team has sent a lot of invites in the last hour. Try again later.', { code: 'INVITE_LIMIT' })
  }
}

/** Emails the invite with its link. Without the email the invite is no use, so a failure is a 502. */
async function mailInvite(req, invite, org, token) {
  const site = appUrl()
  try {
    await sendEmail(teamInvite({ invite, org, inviter: req.user, url: `${site}/invite/${token}`, appUrl: site }))
  } catch {
    throw httpError(502, 'We could not send the invite email just now. Try again in a few minutes.', { code: 'EMAIL_NOT_SENT' })
  }
}

// ---------------------------------------------------------------------------------------------
// Members

/** GET /api/v1/orgs/:orgId/members (member): { members, role }. */
export async function listMembers(req, res) {
  noStore(res).json(await teamView(req.organization._id, req.user.id))
}

/**
 * PATCH /api/v1/orgs/:orgId/members/:userId (owner or admin) { role }
 * Makes a member an Admin or a Recruiter. The owner's role changes only by a transfer.
 */
export async function updateMemberRole(req, res) {
  const target = await memberFrom(req)
  if (target.role === 'owner') {
    throw httpError(403, 'The owner’s role changes only when they hand over ownership.', { code: 'FORBIDDEN' })
  }
  const { role } = req.valid.body
  if (target.role !== role) {
    const before = target.role
    await mongoose.connection.transaction(async (session) => {
      target.role = role
      await target.save({ session })
      await recordAudit(
        req,
        { action: TEAM_ACTIONS.role, target: orgTarget(req.organization), data: { userId: target.user, before, after: role } },
        { session },
      )
    })
  }
  noStore(res).json(await teamView(req.organization._id, req.user.id))
}

/**
 * DELETE /api/v1/orgs/:orgId/members/:userId (owner or admin, or the member themself)
 * Removes a member from the team, or lets a member leave. The owner can do neither.
 */
export async function removeMember(req, res) {
  const leaving = String(req.params.userId) === String(req.user.id)
  if (!leaving && !ORG_ADMIN_ROLES.includes(req.membership.role)) {
    throw httpError(403, 'Only owners and admins can do this.', { code: 'FORBIDDEN' })
  }
  const target = await memberFrom(req)
  if (target.role === 'owner') {
    const message = leaving
      ? 'As the owner you cannot leave. Hand over ownership to another member first.'
      : 'The owner cannot be removed.'
    throw httpError(409, message, { code: 'OWNER_CANNOT_LEAVE' })
  }
  await mongoose.connection.transaction(async (session) => {
    await Membership.deleteOne({ _id: target._id }, { session })
    await recordAudit(
      req,
      {
        action: leaving ? TEAM_ACTIONS.leave : TEAM_ACTIONS.remove,
        target: orgTarget(req.organization),
        data: { userId: target.user, role: target.role },
      },
      { session },
    )
  })
  noStore(res).json(await teamView(req.organization._id, req.user.id))
}

/**
 * POST /api/v1/orgs/:orgId/transfer (owner) { userId }
 * Hands ownership to another member, and the old owner becomes an Admin.
 */
export async function transferOwnership(req, res) {
  const { userId } = req.valid.body
  if (userId === String(req.user.id)) throw validationError({ userId: 'You are the owner already.' })
  const orgId = req.organization._id
  await mongoose.connection.transaction(async (session) => {
    // One operation at a time: a transaction cannot run two at once.
    const owner = await Membership.findOne({ organization: orgId, user: req.user.id, role: 'owner' }).session(session)
    const next = await Membership.findOne({ organization: orgId, user: userId }).session(session)
    if (!owner) throw httpError(403, 'Only the owner can do this.', { code: 'FORBIDDEN' })
    if (!next) throw validationError({ userId: 'Choose a member of your team.' })
    const previousRole = next.role
    next.role = 'owner'
    owner.role = 'admin'
    // The old owner steps down first, so there is never a moment with two owners.
    await owner.save({ session })
    await next.save({ session })
    await recordAudit(
      req,
      { action: TEAM_ACTIONS.transfer, target: orgTarget(req.organization), data: { from: owner.user, to: next.user, previousRole } },
      { session },
    )
  })
  noStore(res).json(await teamView(orgId, req.user.id))
}

// The roles that close with the organization. Drafts stay drafts: they were never public.
const ROLES_THAT_CLOSE = ['open', 'paused', 'in_review']

/** A name as people type it: spaces tidied, case ignored. */
const sameName = (a, b) => a.trim().replace(/\s+/g, ' ').toLowerCase() === b.trim().replace(/\s+/g, ' ').toLowerCase()

/**
 * POST /api/v1/orgs/:orgId/close (owner) { name }
 * Closes the organization for good, once the owner has typed its name. Its profile leaves the
 * directory, its roles close (reason `ngo`) and leave the listing, everyone leaves the team (so
 * each can start or join another organization), the invites still open are withdrawn, and the
 * audit log keeps who was on the team. The record itself stays, closed, for the audit log and
 * the staff. Answers 200 { closed: true }.
 */
export async function closeOrganization(req, res) {
  const org = req.organization
  if (!sameName(req.valid.body.name, org.name)) {
    throw validationError({ name: `Type the name exactly as it is shown: ${org.name}` })
  }
  await mongoose.connection.transaction(async (session) => {
    const now = new Date()
    // Only an active organization can close; another request may have got there first.
    const closed = await Organization.findOneAndUpdate(
      { _id: org._id, status: 'active' },
      { $set: { status: 'closed', closure: { by: req.user.id, at: now } } },
      { session, returnDocument: 'after' },
    )
    if (!closed) {
      throw httpError(409, 'This organization is suspended or closed already.', { code: 'ORGANIZATION_NOT_ACTIVE' })
    }
    const rolesClosed = await Opportunity.updateMany(
      { organization: org._id, status: { $in: ROLES_THAT_CLOSE } },
      { $set: { status: 'closed', closedReason: 'ngo', closedAt: now, listed: false } },
      { session },
    )
    const members = await Membership.find({ organization: org._id }, { user: 1, role: 1 }).session(session).lean()
    await Membership.deleteMany({ organization: org._id }, { session })
    const withdrawn = await Invite.updateMany(
      { organization: org._id, ...OPEN, expiresAt: { $gt: now } },
      { $set: { revokedAt: now, revokedBy: req.user.id } },
      { session },
    )
    await recordAudit(
      req,
      {
        action: TEAM_ACTIONS.close,
        target: orgTarget(org),
        data: {
          members: members.map((member) => ({ userId: member.user, role: member.role })),
          invitesWithdrawn: withdrawn.modifiedCount,
          rolesClosed: rolesClosed.modifiedCount,
        },
      },
      { session },
    )
  })
  noStore(res).json({ closed: true })
}

// ---------------------------------------------------------------------------------------------
// Invites, for the team's owner and admins

/** GET /api/v1/orgs/:orgId/invites (owner or admin): { invites }, pending and expired. */
export async function listInvites(req, res) {
  noStore(res).json({ invites: await invitesOf(req.organization._id) })
}

/**
 * POST /api/v1/orgs/:orgId/invites (owner or admin) { email, role }
 * Emails an invite that works for seven days, and returns 201 { invites }. An expired invite to
 * the same address is replaced; a pending one is refused (resend it instead).
 */
export async function createInvite(req, res) {
  const org = req.organization
  const { email, role } = req.valid.body
  const now = new Date()

  const user = await mongoose.connection.db.collection('users').findOne({ email }, { projection: { _id: 1 } })
  if (user && (await Membership.exists({ organization: org._id, user: user._id }))) {
    const message = `${email} is already on your team.`
    throw httpError(409, message, { code: 'ALREADY_MEMBER', fields: { email: message } })
  }
  const earlier = await Invite.findOne({ organization: org._id, email, ...OPEN })
  if (earlier && earlier.expiresAt > now) {
    const message = 'An invite to this address is already waiting. You can send it again from the list.'
    throw httpError(409, message, { code: 'INVITE_PENDING', fields: { email: message } })
  }
  await assertRoom(org._id, now)
  await assertEmailBudget(org._id, now)

  const { token, tokenHash } = newToken()
  const invite = new Invite({
    organization: org._id,
    email,
    role,
    tokenHash,
    invitedBy: req.user.id,
    sentAt: now,
    expiresAt: new Date(now.getTime() + INVITE_TTL_DAYS * DAY_MS),
  })
  await invite.validate()
  await mailInvite(req, invite, org, token)
  await mongoose.connection.transaction(async (session) => {
    if (earlier) {
      earlier.revokedAt = now
      earlier.revokedBy = req.user.id
      await earlier.save({ session })
    }
    await invite.save({ session })
    await recordAudit(
      req,
      { action: TEAM_ACTIONS.invite, target: orgTarget(org), data: { inviteId: invite._id, email, role } },
      { session },
    )
  })
  noStore(res).status(201).json({ invites: await invitesOf(org._id) })
}

/**
 * POST /api/v1/orgs/:orgId/invites/:inviteId/resend (owner or admin)
 * Emails the invite again with a new link that works for seven days; the old link stops working.
 */
export async function resendInvite(req, res) {
  const org = req.organization
  const invite = await openInviteFrom(req)
  const now = new Date()
  if (now - invite.sentAt < INVITE_RESEND_WAIT_SECONDS * 1000) {
    throw httpError(429, 'This invite went out less than a minute ago. Wait a moment before sending it again.', {
      code: 'RESEND_TOO_SOON',
    })
  }
  // An expired invite counts towards the limits again once it is sent.
  if (invite.expiresAt <= now) await assertRoom(org._id, now, { except: invite._id })
  await assertEmailBudget(org._id, now)

  const { token, tokenHash } = newToken()
  invite.tokenHash = tokenHash
  invite.sentAt = now
  invite.expiresAt = new Date(now.getTime() + INVITE_TTL_DAYS * DAY_MS)
  await mailInvite(req, invite, org, token)
  await mongoose.connection.transaction(async (session) => {
    await invite.save({ session })
    await recordAudit(
      req,
      { action: TEAM_ACTIONS.resend, target: orgTarget(org), data: { inviteId: invite._id, email: invite.email, role: invite.role } },
      { session },
    )
  })
  noStore(res).json({ invites: await invitesOf(org._id) })
}

/** DELETE /api/v1/orgs/:orgId/invites/:inviteId (owner or admin): withdraws an open invite. */
export async function revokeInvite(req, res) {
  const org = req.organization
  const invite = await openInviteFrom(req)
  await mongoose.connection.transaction(async (session) => {
    invite.revokedAt = new Date()
    invite.revokedBy = req.user.id
    await invite.save({ session })
    await recordAudit(
      req,
      { action: TEAM_ACTIONS.revoke, target: orgTarget(org), data: { inviteId: invite._id, email: invite.email, role: invite.role } },
      { session },
    )
  })
  noStore(res).json({ invites: await invitesOf(org._id) })
}

// ---------------------------------------------------------------------------------------------
// The invite link

/** The invite for a link's token, or null. */
function findByToken(token, session = null) {
  if (typeof token !== 'string' || token.length === 0 || token.length > TOKEN_MAX_LENGTH) return null
  return Invite.findOne({ tokenHash: hashToken(token) }).session(session)
}

/** accepted, expired (also when revoked, or the organization is not active) or pending. */
function statusOf(invite, org, now) {
  if (invite.acceptedAt) return 'accepted'
  if (invite.revokedAt || invite.expiresAt <= now || org?.status !== 'active') return 'expired'
  return 'pending'
}

/**
 * GET /api/v1/invites/:token (anyone with the link)
 * { invite: { organization, role, email, invitedBy, expiresAt, status } } for the invite page.
 * A revoked invite reads as expired (spec N-09); a link that never existed answers 404.
 */
export async function getInvite(req, res) {
  const invite = await findByToken(req.params.token)
  if (!invite) throw inviteNotFound()
  const org = await Organization.findById(invite.organization).lean()
  if (!org) throw inviteNotFound()
  const inviter = (await usersById([invite.invitedBy])).get(String(invite.invitedBy))
  noStore(res).json({
    invite: {
      organization: { name: org.name, city: org.city, state: org.state, causes: org.causes ?? [] },
      role: invite.role,
      email: invite.email,
      invitedBy: inviter?.name ?? '',
      expiresAt: invite.expiresAt,
      status: statusOf(invite, org, new Date()),
    },
  })
}

/**
 * POST /api/v1/invites/:token/accept (signed in, confirmed email)
 * Joins the team with the invited role when the account is an NGO account with the invited
 * address and no organization yet, and returns { organization: { id, name }, role }.
 */
export async function acceptInvite(req, res) {
  const now = new Date()
  let joined = null
  try {
    await mongoose.connection.transaction(async (session) => {
      const invite = await findByToken(req.params.token, session)
      if (!invite) throw inviteNotFound()
      const org = await Organization.findById(invite.organization).session(session)
      const status = statusOf(invite, org, now)
      if (status === 'accepted') throw httpError(409, 'This invite has already been used.', { code: 'INVITE_USED' })
      if (status === 'expired') {
        throw httpError(410, 'This invite has expired. Ask whoever invited you to send a new one.', { code: 'INVITE_EXPIRED' })
      }
      if (req.user.email.toLowerCase() !== invite.email) {
        throw httpError(403, `This invite was sent to ${invite.email}. Log in with that address to accept it.`, {
          code: 'INVITE_EMAIL_MISMATCH',
        })
      }
      if (req.user.accountType !== 'ngo') {
        throw httpError(403, 'Only NGO accounts can join a team. Ask for the invite to go to another address.', {
          code: 'WRONG_ACCOUNT_TYPE',
        })
      }
      if (await Membership.exists({ user: req.user.id }).session(session)) {
        throw httpError(409, 'You already belong to an organization, and a person can belong to only one.', {
          code: 'ALREADY_IN_ORGANIZATION',
        })
      }
      if ((await Membership.countDocuments({ organization: org._id }).session(session)) >= TEAM_MAX_MEMBERS) {
        throw httpError(409, `This team already has ${TEAM_MAX_MEMBERS} members, the most a team can have.`, { code: 'TEAM_FULL' })
      }

      invite.acceptedAt = now
      invite.acceptedBy = req.user.id
      await invite.save({ session })
      await Membership.create([{ organization: org._id, user: req.user.id, role: invite.role, invitedBy: invite.invitedBy }], {
        session,
      })
      // Any other invite to the same address from this team has done its job.
      await Invite.updateMany(
        { organization: org._id, email: invite.email, _id: { $ne: invite._id }, ...OPEN },
        { $set: { revokedAt: now } },
        { session },
      )
      await recordAudit(
        req,
        { action: TEAM_ACTIONS.join, target: orgTarget(org), data: { inviteId: invite._id, role: invite.role, invitedBy: invite.invitedBy } },
        { session },
      )
      joined = { organization: { id: String(org._id), name: org.name }, role: invite.role }
    })
  } catch (error) {
    // Two joins at once: the one-organization-per-person index refuses the second.
    if (error?.code === 11000) {
      throw httpError(409, 'You already belong to an organization, and a person can belong to only one.', {
        code: 'ALREADY_IN_ORGANIZATION',
      })
    }
    throw error
  }
  noStore(res).json(joined)
}
