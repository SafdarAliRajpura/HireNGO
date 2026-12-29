import { Router } from 'express'
import { DECIDING_STAFF_ROLES } from '../constants/accounts.js'
import { listContactMessages, setContactStatus } from '../controllers/adminContact.controller.js'
import { createFaq, listAdminFaqs, moveFaq, updateFaq } from '../controllers/adminFaqs.controller.js'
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
import { contactQueueQuery, contactStatusBody } from '../validation/contact.schemas.js'
import { faqChangesBody, moveFaqBody, newFaqBody } from '../validation/faqs.schemas.js'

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

// The FAQ page's questions (Week 2). Any staff member may write them; support staff answer
// people's questions, so they keep the answers up to date too.
router.get('/admin/faqs', ...staff, listAdminFaqs)
router.post('/admin/faqs', ...staff, validate({ body: newFaqBody }), createFaq)
router.patch('/admin/faqs/:id', ...staff, validate({ body: faqChangesBody }), updateFaq)
router.post('/admin/faqs/:id/move', ...staff, validate({ body: moveFaqBody }), moveFaq)

// Messages sent through the Contact Us form (Week 2). Any staff member may read and handle them.
router.get('/admin/contact', ...staff, validate({ query: contactQueueQuery }), listContactMessages)
router.patch('/admin/contact/:id', ...staff, validate({ body: contactStatusBody }), setContactStatus)

export default router
