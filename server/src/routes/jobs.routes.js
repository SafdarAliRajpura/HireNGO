import { Router } from 'express'
import { getJob, listJobs } from '../controllers/jobs.controller.js'
import validate from '../middleware/validate.js'
import { listJobsQuery } from '../validation/jobs.schemas.js'

const router = Router()

router.get('/jobs', validate({ query: listJobsQuery }), listJobs)
router.get('/jobs/:slug', getJob)

export default router
