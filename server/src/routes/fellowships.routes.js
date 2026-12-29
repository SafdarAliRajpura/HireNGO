import { Router } from 'express'
import { getFellowship, listFellowships } from '../controllers/fellowships.controller.js'
import validate from '../middleware/validate.js'
import { listFellowshipsQuery } from '../validation/fellowships.schemas.js'

const router = Router()

router.get('/fellowships', validate({ query: listFellowshipsQuery }), listFellowships)
router.get('/fellowships/:slug', getFellowship)

export default router
