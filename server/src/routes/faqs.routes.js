import { Router } from 'express'
import { listFaqs } from '../controllers/faqs.controller.js'
import validate from '../middleware/validate.js'
import { listFaqsQuery } from '../validation/faqs.schemas.js'

// The public FAQ (Week 2). No sign-in needed. Staff write it through /admin/faqs.
const router = Router()

router.get('/faqs', validate({ query: listFaqsQuery }), listFaqs)

export default router
