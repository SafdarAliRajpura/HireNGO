import { Router } from 'express'
import {
  closeOpportunity,
  deleteOpportunity,
  duplicateOpportunity,
  listOrgOpportunities,
  pauseOpportunity,
  resumeOpportunity,
} from '../controllers/orgOpportunities.controller.js'
import { requireUser } from '../middleware/auth.js'
import { requireMember } from '../middleware/organization.js'
import validate from '../middleware/validate.js'
import { closeOpportunityBody, orgOpportunitiesQuery } from '../validation/orgOpportunities.schemas.js'

// An organization's own roles (docs/MVP_SPEC.md, 8.5). Every member, recruiters included, may
// manage them.
const router = Router()

const member = [requireUser, requireMember()]

router.get('/orgs/:orgId/opportunities', ...member, validate({ query: orgOpportunitiesQuery }), listOrgOpportunities)
router.delete('/orgs/:orgId/opportunities/:id', ...member, deleteOpportunity)
router.post('/orgs/:orgId/opportunities/:id/pause', ...member, pauseOpportunity)
router.post('/orgs/:orgId/opportunities/:id/resume', ...member, resumeOpportunity)
router.post('/orgs/:orgId/opportunities/:id/close', ...member, validate({ body: closeOpportunityBody }), closeOpportunity)
router.post('/orgs/:orgId/opportunities/:id/duplicate', ...member, duplicateOpportunity)

export default router
