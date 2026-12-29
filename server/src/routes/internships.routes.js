import { Router } from 'express'
import { getInternship, listInternships } from '../controllers/internships.controller.js'
import validate from '../middleware/validate.js'
import { listInternshipsQuery } from '../validation/internships.schemas.js'

const router = Router()

router.get('/internships', validate({ query: listInternshipsQuery }), listInternships)
router.get('/internships/:slug', getInternship)

export default router
