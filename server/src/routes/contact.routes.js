import { Router } from 'express'
import { sendContactMessage } from '../controllers/contact.controller.js'
import validate from '../middleware/validate.js'
import { contactBody } from '../validation/contact.schemas.js'

// The Contact Us form (Week 2). No sign-in needed; app.js limits how often one address can send.
const router = Router()

router.post('/contact', validate({ body: contactBody }), sendContactMessage)

export default router
