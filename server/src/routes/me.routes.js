import { Router } from 'express'
import { CV_MAX_BYTES, CV_TYPES } from '../constants/files.js'
import { getSignInOptions, setAccountType } from '../controllers/account.controller.js'
import { getMe, getSession, updateMe } from '../controllers/me.controller.js'
import { deleteCv, getProfile, putCv, saveProfile, updateProfile } from '../controllers/profile.controller.js'
import { getRecommendations } from '../controllers/recommendations.controller.js'
import { listSaved, listSavedIds, saveRole, unsaveRole } from '../controllers/saved.controller.js'
import { getSecurity, signOutDevice } from '../controllers/security.controller.js'
import { optionalUser, requireAccountType, requireUser, requireVerifiedEmail } from '../middleware/auth.js'
import readUpload from '../middleware/upload.js'
import validate from '../middleware/validate.js'
import { accountPatch, accountTypeBody } from '../validation/account.schemas.js'
import { talentProfileBody, talentProfilePatch } from '../validation/profile.schemas.js'

const router = Router()

// A signed-in job seeker or volunteer with a confirmed email.
const talentOnly = [requireUser, requireVerifiedEmail, requireAccountType('talent')]

router.get('/me', requireUser, getMe)
router.patch('/me', requireUser, validate({ body: accountPatch }), updateMe)
router.get('/me/security', requireUser, getSecurity)
router.delete('/me/sessions/:sessionId', requireUser, signOutDevice)
router.get('/session', optionalUser, getSession)
router.get('/sign-in-options', getSignInOptions)
router.post('/me/account-type', requireUser, requireVerifiedEmail, validate({ body: accountTypeBody }), setAccountType)
router.get('/me/profile', ...talentOnly, getProfile)
router.put('/me/profile', ...talentOnly, validate({ body: talentProfileBody }), saveProfile)
router.patch('/me/profile', ...talentOnly, validate({ body: talentProfilePatch }), updateProfile)
router.put('/me/profile/cv', ...talentOnly, readUpload({ maxBytes: CV_MAX_BYTES, types: CV_TYPES }), putCv)
router.delete('/me/profile/cv', ...talentOnly, deleteCv)
router.get('/me/recommendations', ...talentOnly, getRecommendations)
router.get('/me/saved', ...talentOnly, listSaved)
router.get('/me/saved/ids', ...talentOnly, listSavedIds)
router.put('/me/saved/:opportunityId', ...talentOnly, saveRole)
router.delete('/me/saved/:opportunityId', ...talentOnly, unsaveRole)

export default router
