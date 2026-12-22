import { Router } from 'express'
import { getNgo, listNgos, openNgoLogo } from '../controllers/ngos.controller.js'
import validate from '../middleware/validate.js'
import { listNgosQuery } from '../validation/ngos.schemas.js'

// The public NGO directory and profiles (docs/MVP_SPEC.md, 8.4). No sign-in needed.
const router = Router()

router.get('/ngos', validate({ query: listNgosQuery }), listNgos)
router.get('/ngos/:slug', getNgo)
router.get('/ngos/:slug/logo', openNgoLogo)

export default router
