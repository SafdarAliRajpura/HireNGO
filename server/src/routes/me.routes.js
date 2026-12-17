import { Router } from 'express'
import { getMe } from '../controllers/me.controller.js'
import { requireUser } from '../middleware/auth.js'

const router = Router()

router.get('/me', requireUser, getMe)

export default router
