import { Router } from 'express'
import healthRoutes from './health.routes.js'
import v1Routes from './v1.routes.js'

// The /api router: the health check stays at /api/health and everything else is versioned.
const router = Router()

router.use(healthRoutes)
router.use('/v1', v1Routes)

export default router
