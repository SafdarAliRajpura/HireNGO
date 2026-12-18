import { Router } from 'express'
import { DOCUMENT_MAX_BYTES, DOCUMENT_TYPES, LOGO_MAX_BYTES, LOGO_TYPES } from '../constants/files.js'
import { ORG_ADMIN_ROLES } from '../constants/organizations.js'
import {
  addDocument,
  createOrganization,
  deleteLogo,
  getMyOrganization,
  getOrganization,
  putLogo,
  removeDocument,
  saveVerification,
  submitVerification,
  updateOrganization,
} from '../controllers/organizations.controller.js'
import { requireAccountType, requireUser, requireVerifiedEmail } from '../middleware/auth.js'
import { requireMember } from '../middleware/organization.js'
import readUpload from '../middleware/upload.js'
import validate from '../middleware/validate.js'
import { documentQuery, organizationBody, organizationPatch, verificationBody } from '../validation/organization.schemas.js'

const router = Router()

// A signed-in NGO account with a confirmed email.
const ngoOnly = [requireUser, requireVerifiedEmail, requireAccountType('ngo')]
// The organization's owner or an admin.
const orgAdmin = [requireUser, requireMember(ORG_ADMIN_ROLES)]

router.get('/me/organization', ...ngoOnly, getMyOrganization)
router.post('/orgs', ...ngoOnly, validate({ body: organizationBody }), createOrganization)
router.get('/orgs/:orgId', requireUser, requireMember(), getOrganization)
router.patch('/orgs/:orgId', ...orgAdmin, validate({ body: organizationPatch }), updateOrganization)
router.put('/orgs/:orgId/logo', ...orgAdmin, readUpload({ maxBytes: LOGO_MAX_BYTES, types: LOGO_TYPES }), putLogo)
router.delete('/orgs/:orgId/logo', ...orgAdmin, deleteLogo)
router.put('/orgs/:orgId/verification', ...orgAdmin, validate({ body: verificationBody }), saveVerification)
router.post(
  '/orgs/:orgId/verification/documents',
  ...orgAdmin,
  validate({ query: documentQuery }),
  readUpload({ maxBytes: DOCUMENT_MAX_BYTES, types: DOCUMENT_TYPES }),
  addDocument,
)
router.delete('/orgs/:orgId/verification/documents/:fileId', ...orgAdmin, removeDocument)
router.post('/orgs/:orgId/verification/submit', ...orgAdmin, submitVerification)

export default router
