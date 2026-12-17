import { Router } from 'express'
import jobsRoutes from './jobs.routes.js'
import meRoutes from './me.routes.js'

// Version 1 of the API, mounted at /api/v1. Mount each route module here. The sign-in
// endpoints under /api/v1/auth are mounted in app.js, before the JSON body parser.
const router = Router()

router.use(jobsRoutes)
router.use(meRoutes)

export default router
