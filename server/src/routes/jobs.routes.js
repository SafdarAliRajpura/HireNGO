import { Router } from 'express'
import { getJob, listCities, listJobs } from '../controllers/jobs.controller.js'
import validate from '../middleware/validate.js'
import { listJobsQuery } from '../validation/jobs.schemas.js'

const router = Router()

router.get('/jobs', validate({ query: listJobsQuery }), listJobs)
// Before /jobs/:slug, so "cities" is not read as a role's slug.
router.get('/jobs/cities', listCities)
router.get('/jobs/:slug', getJob)

export default router
