import { team } from '../data/team.js'
import { requestProblem } from './account.js'
import { sendJson } from './api.js'
import { ORG_ADMIN_ROLES } from './ngoOrganization.js'
import { loginPath } from './nextPath.js'

// An organization's team and its invites (/api/v1/orgs/:orgId/members and /invites, and the
// invite link /invites/:token), and the checks the team page runs before sending. The server
// has the final say; these limits match server/src/constants/team.js.

export const TEAM_PATH = '/org/team'
export const ORG_HOME_PATH = '/org'
export const INVITE_PATH = '/invite'
// The roles an invite can give, in the order the page offers them.
export const INVITE_ROLES = ['recruiter', 'admin']
export const TEAM_MAX_MEMBERS = 25
export const TEAM_MAX_PENDING_INVITES = 20

// Deliberately simple: something@something.tld, with no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const membersApi = (orgId) => `/orgs/${orgId}/members`
export const invitesApi = (orgId) => `/orgs/${orgId}/invites`
export const inviteApi = (token) => `/invites/${encodeURIComponent(token)}`
export const invitePath = (token) => `${INVITE_PATH}/${encodeURIComponent(token)}`

/** True for the roles that may invite people and change the team. */
export const canManageTeam = (role) => ORG_ADMIN_ROLES.includes(role)

/**
 * What the person viewing the page (in myRole) may do to a member: 'makeAdmin' or
 * 'makeRecruiter', 'makeOwner' (the owner only), 'remove', or 'leave' on their own row. Nobody
 * changes or removes the owner, and the owner cannot leave.
 */
export function memberActions(member, myRole) {
  if (member.you) return member.role === 'owner' ? [] : ['leave']
  if (member.role === 'owner' || !canManageTeam(myRole)) return []
  const actions = [member.role === 'admin' ? 'makeRecruiter' : 'makeAdmin']
  if (myRole === 'owner') actions.push('makeOwner')
  actions.push('remove')
  return actions
}

/** Checks the invite form. Returns a message for each field with a problem. */
export function validateInvite({ email, role }) {
  const errors = {}
  const address = email.trim()
  if (!address) errors.email = team.invite.errors.emailMissing
  else if (!EMAIL_PATTERN.test(address)) errors.email = team.invite.errors.emailInvalid
  if (!INVITE_ROLES.includes(role)) errors.role = team.invite.errors.roleMissing
  return errors
}

// Refusals whose message from the server reads well as it is.
const SHOWN_AS_SENT = [
  'ALREADY_MEMBER',
  'INVITE_PENDING',
  'TEAM_FULL',
  'TOO_MANY_INVITES',
  'INVITE_LIMIT',
  'RESEND_TOO_SOON',
  'EMAIL_NOT_SENT',
  'OWNER_CANNOT_LEAVE',
  'FORBIDDEN',
  'NOT_FOUND',
  'ORGANIZATION_NOT_ACTIVE',
  'INVITE_NOT_FOUND',
  'INVITE_EXPIRED',
  'INVITE_USED',
  'INVITE_EMAIL_MISMATCH',
  'WRONG_ACCOUNT_TYPE',
  'ALREADY_IN_ORGANIZATION',
  'EMAIL_NOT_VERIFIED',
]

/**
 * Turns a failed team request (an ApiError) into { fields, message }: fields holds messages for
 * the form's fields, message one for the request as a whole (or null).
 */
export function teamFailure(error, formFields = []) {
  const fields = Object.fromEntries(Object.entries(error.fields ?? {}).filter(([field]) => formFields.includes(field)))
  if (Object.keys(fields).length > 0) return { fields, message: null }
  if (SHOWN_AS_SENT.includes(error.code) || (error.code === 'VALIDATION_FAILED' && error.message)) {
    return { fields: {}, message: error.message }
  }
  return { fields: {}, message: requestProblem(error) }
}

/**
 * Which part of the invite page shows: 'accepted' or 'expired' for an invite that no longer
 * works; otherwise 'signedOut', 'wrongEmail' (signed in with another address), 'noType' (a
 * Google account still to choose its type), 'wrongType' (not an NGO account) or 'ready'.
 */
export function inviteStep(invite, session) {
  if (invite.status !== 'pending') return invite.status
  if (session.status !== 'signedIn') return 'signedOut'
  const { user } = session
  if (user.email.toLowerCase() !== invite.email.toLowerCase()) return 'wrongEmail'
  if (!user.accountType) return 'noType'
  if (user.accountType !== 'ngo') return 'wrongType'
  return 'ready'
}

/** Sign-up from an invite: an NGO account with the invited address, coming back to the invite. */
export function signupFromInvite(invite, token) {
  const params = new URLSearchParams({ as: 'ngo', email: invite.email, next: invitePath(token) })
  return `/signup?${params}`
}

/** Log in from an invite, coming back to it. */
export const loginFromInvite = (token) => loginPath({ pathname: invitePath(token) })

/** A Google account without a type chooses NGO, then comes back to the invite. */
export function welcomeFromInvite(token) {
  const params = new URLSearchParams({ as: 'ngo', next: invitePath(token) })
  return `/welcome?${params}`
}

// Requests. Each returns what the page shows next.

/** Sends an invite; returns the invites now open. */
export async function sendInvite(orgId, { email, role }) {
  return (await sendJson(invitesApi(orgId), { email: email.trim(), role })).invites
}

export async function resendInvite(orgId, inviteId) {
  return (await sendJson(`${invitesApi(orgId)}/${inviteId}/resend`)).invites
}

export async function withdrawInvite(orgId, inviteId) {
  return (await sendJson(`${invitesApi(orgId)}/${inviteId}`, undefined, { method: 'DELETE' })).invites
}

/** Gives a member a new role; returns { members, role }. */
export function changeRole(orgId, userId, role) {
  return sendJson(`${membersApi(orgId)}/${userId}`, { role }, { method: 'PATCH' })
}

/** Removes a member, or leaves when userId is the caller's; returns { members, role }. */
export function removeMember(orgId, userId) {
  return sendJson(`${membersApi(orgId)}/${userId}`, undefined, { method: 'DELETE' })
}

/** Hands ownership to a member; returns { members, role }. */
export function transferOwnership(orgId, userId) {
  return sendJson(`/orgs/${orgId}/transfer`, { userId })
}

/** A name as people type it, for comparing: spaces tidied, case ignored. */
const nameKey = (value) => value.trim().replace(/\s+/g, ' ').toLowerCase()

/** What is wrong with the name typed to confirm closing the organization, or null. */
export function closeNameProblem(typed, name) {
  if (!typed.trim()) return team.close.errors.missing
  if (nameKey(typed) !== nameKey(name)) return team.close.errors.mismatch(name)
  return null
}

/** Closes the organization for good, with its name typed to confirm; returns { closed: true }. */
export function closeOrganization(orgId, name) {
  return sendJson(`/orgs/${orgId}/close`, { name: name.trim() })
}

/** Joins the team; returns { organization: { id, name }, role }. */
export function acceptInvite(token) {
  return sendJson(`${inviteApi(token)}/accept`)
}
