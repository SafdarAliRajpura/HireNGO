import { Router } from 'express'
import { ORG_ADMIN_ROLES } from '../constants/organizations.js'
import {
  acceptInvite,
  closeOrganization,
  createInvite,
  getInvite,
  listInvites,
  listMembers,
  removeMember,
  resendInvite,
  revokeInvite,
  transferOwnership,
  updateMemberRole,
} from '../controllers/team.controller.js'
import { requireUser, requireVerifiedEmail } from '../middleware/auth.js'
import { requireMember } from '../middleware/organization.js'
import validate from '../middleware/validate.js'
import { closeBody, inviteBody, memberRoleBody, transferBody } from '../validation/team.schemas.js'

// An organization's team and its invites (docs/MVP_SPEC.md, B5 and 8.4).
const router = Router()

// Any member, the owner or an admin, or the owner alone.
const member = [requireUser, requireMember()]
const orgAdmin = [requireUser, requireMember(ORG_ADMIN_ROLES)]
const owner = [requireUser, requireMember(['owner'])]

router.get('/orgs/:orgId/members', ...member, listMembers)
router.patch('/orgs/:orgId/members/:userId', ...orgAdmin, validate({ body: memberRoleBody }), updateMemberRole)
router.delete('/orgs/:orgId/members/:userId', ...member, removeMember)
router.post('/orgs/:orgId/transfer', ...owner, validate({ body: transferBody }), transferOwnership)
router.post('/orgs/:orgId/close', ...owner, validate({ body: closeBody }), closeOrganization)

router.get('/orgs/:orgId/invites', ...orgAdmin, listInvites)
router.post('/orgs/:orgId/invites', ...orgAdmin, validate({ body: inviteBody }), createInvite)
router.post('/orgs/:orgId/invites/:inviteId/resend', ...orgAdmin, resendInvite)
router.delete('/orgs/:orgId/invites/:inviteId', ...orgAdmin, revokeInvite)

// The link in the invite email: anyone with it may look; accepting needs the invited account.
router.get('/invites/:token', getInvite)
router.post('/invites/:token/accept', requireUser, requireVerifiedEmail, acceptInvite)

export default router
