import { Router } from 'express'
import healthRoutes from './health.routes.js'
import jobsRoutes from './jobs.routes.js'

// Main /api router. Mount each route module here.
const router = Router()

router.use(healthRoutes)
router.use(jobsRoutes)

export default router
