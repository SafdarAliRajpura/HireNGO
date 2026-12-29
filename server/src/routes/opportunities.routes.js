import { Router } from 'express'
import { getOpportunity, listCities, listOpportunities, listStates } from '../controllers/opportunities.controller.js'
import validate from '../middleware/validate.js'
import { listCitiesQuery, listOpportunitiesQuery, listStatesQuery } from '../validation/opportunities.schemas.js'

const router = Router()

router.get('/opportunities', validate({ query: listOpportunitiesQuery }), listOpportunities)
// Before /opportunities/:slug, so "cities" and "states" are not read as a role's slug.
router.get('/opportunities/cities', validate({ query: listCitiesQuery }), listCities)
router.get('/opportunities/states', validate({ query: listStatesQuery }), listStates)
router.get('/opportunities/:slug', getOpportunity)

export default router
