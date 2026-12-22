import { Router } from 'express'
import { getOpportunity, listCities, listOpportunities } from '../controllers/opportunities.controller.js'
import validate from '../middleware/validate.js'
import { listOpportunitiesQuery } from '../validation/opportunities.schemas.js'

const router = Router()

router.get('/opportunities', validate({ query: listOpportunitiesQuery }), listOpportunities)
// Before /opportunities/:slug, so "cities" is not read as a role's slug.
router.get('/opportunities/cities', listCities)
router.get('/opportunities/:slug', getOpportunity)

export default router
