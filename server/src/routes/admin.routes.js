import { Router } from 'express'
import { DECIDING_STAFF_ROLES } from '../constants/accounts.js'
import {
  approveVerification,
  getVerification,
  listVerifications,
  rejectVerification,
  revokeVerification,
} from '../controllers/admin.controller.js'
import {
  approveReviewRole,
  getReviewRole,
  listReviewRoles,
  rejectReviewRole,
  removeReviewRole,
} from '../controllers/adminOpportunities.controller.js'
import { requireUser } from '../middleware/auth.js'
import { requireStaff } from '../middleware/staff.js'
import validate from '../middleware/validate.js'
import {
  approveBody,
  decisionBody,
  reviewQueueQuery,
  roleDecisionBody,
  roleReviewQueueQuery,
} from '../validation/admin.schemas.js'

const router = Router()

// Any HireNGO staff member; everyone else gets 404.
const staff = [requireUser, requireStaff()]
// Staff who may decide: moderators and super admins. Support staff get 403.
const deciding = [requireUser, requireStaff(DECIDING_STAFF_ROLES)]

router.get('/admin/verifications', ...staff, validate({ query: reviewQueueQuery }), listVerifications)
router.get('/admin/verifications/:orgId', ...staff, getVerification)
router.post('/admin/verifications/:orgId/approve', ...deciding, validate({ body: approveBody }), approveVerification)
router.post('/admin/verifications/:orgId/reject', ...deciding, validate({ body: decisionBody }), rejectVerification)
router.post('/admin/verifications/:orgId/revoke', ...deciding, validate({ body: decisionBody }), revokeVerification)

// Roles the scam checks held back (C4).
router.get('/admin/opportunities', ...staff, validate({ query: roleReviewQueueQuery }), listReviewRoles)
router.get('/admin/opportunities/:id', ...staff, getReviewRole)
router.post('/admin/opportunities/:id/approve', ...deciding, approveReviewRole)
router.post('/admin/opportunities/:id/reject', ...deciding, validate({ body: roleDecisionBody }), rejectReviewRole)
router.post('/admin/opportunities/:id/remove', ...deciding, validate({ body: roleDecisionBody }), removeReviewRole)

export default router
