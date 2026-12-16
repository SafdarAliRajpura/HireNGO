import { Router } from 'express'
import { getJob, listJobs } from '../controllers/jobs.controller.js'

const router = Router()

router.get('/jobs', listJobs)
router.get('/jobs/:slug', getJob)

export default router
