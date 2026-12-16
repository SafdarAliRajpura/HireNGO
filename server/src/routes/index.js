import { Router } from 'express'
import healthRoutes from './health.routes.js'

// Main /api router. Mount each route module here.
const router = Router()

router.use(healthRoutes)

export default router
