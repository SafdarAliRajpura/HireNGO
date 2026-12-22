// An organization's team: inviting colleagues and managing members (docs/MVP_SPEC.md, B5, 6.7,
// 7.4 and 7.5). client/src/lib/team.js holds the same limits for the page's own checks.

// The roles an invite can give. Owner is never invited: it changes hands only by a transfer.
export const INVITE_ROLES = ['admin', 'recruiter']
export const INVITE_TTL_DAYS = 7
export const TEAM_MAX_MEMBERS = 25
export const TEAM_MAX_PENDING_INVITES = 20
// An invite email goes again at most once a minute.
export const INVITE_RESEND_WAIT_SECONDS = 60
// Invite emails (new and resent) one organization may send in an hour.
export const INVITE_EMAILS_PER_HOUR = 30

// How team changes are named in the audit log. Each entry's target is the organization.
export const TEAM_ACTIONS = {
  invite: 'invite.send',
  resend: 'invite.resend',
  revoke: 'invite.revoke',
  join: 'membership.join',
  role: 'membership.role',
  remove: 'membership.remove',
  leave: 'membership.leave',
  transfer: 'organization.transfer',
  close: 'organization.close',
}

// How the roles read in emails and messages.
export const MEMBER_ROLE_NAMES = { owner: 'Owner', admin: 'Admin', recruiter: 'Recruiter' }
