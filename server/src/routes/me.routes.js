import { Router } from 'express'
import { getSignInOptions, setAccountType } from '../controllers/account.controller.js'
import { getMe, getSession } from '../controllers/me.controller.js'
import { getProfile, saveProfile } from '../controllers/profile.controller.js'
import { getRecommendations } from '../controllers/recommendations.controller.js'
import { optionalUser, requireAccountType, requireUser, requireVerifiedEmail } from '../middleware/auth.js'
import validate from '../middleware/validate.js'
import { accountTypeBody } from '../validation/account.schemas.js'
import { talentProfileBody } from '../validation/profile.schemas.js'

const router = Router()

// A signed-in job seeker or volunteer with a confirmed email.
const talentOnly = [requireUser, requireVerifiedEmail, requireAccountType('talent')]

router.get('/me', requireUser, getMe)
router.get('/session', optionalUser, getSession)
router.get('/sign-in-options', getSignInOptions)
router.post('/me/account-type', requireUser, requireVerifiedEmail, validate({ body: accountTypeBody }), setAccountType)
router.get('/me/profile', ...talentOnly, getProfile)
router.put('/me/profile', ...talentOnly, validate({ body: talentProfileBody }), saveProfile)
router.get('/me/recommendations', ...talentOnly, getRecommendations)

export default router
