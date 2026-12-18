import { Router } from 'express'
import { getMe, getSession } from '../controllers/me.controller.js'
import { optionalUser, requireUser } from '../middleware/auth.js'

const router = Router()

router.get('/me', requireUser, getMe)
router.get('/session', optionalUser, getSession)

export default router
