import { Router } from 'express'
import jobsRoutes from './jobs.routes.js'

// Version 1 of the API, mounted at /api/v1. Mount each route module here.
const router = Router()

router.use(jobsRoutes)

export default router
