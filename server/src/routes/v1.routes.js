import { Router } from 'express'
import adminRoutes from './admin.routes.js'
import contactRoutes from './contact.routes.js'
import faqsRoutes from './faqs.routes.js'
import fellowshipsRoutes from './fellowships.routes.js'
import filesRoutes from './files.routes.js'
import internshipsRoutes from './internships.routes.js'
import meRoutes from './me.routes.js'
import ngosRoutes from './ngos.routes.js'
import opportunitiesRoutes from './opportunities.routes.js'
import orgOpportunitiesRoutes from './orgOpportunities.routes.js'
import organizationsRoutes from './organizations.routes.js'
import teamRoutes from './team.routes.js'

// Version 1 of the API, mounted at /api/v1. Mount each route module here. The sign-in
// endpoints under /api/v1/auth are mounted in app.js, before the JSON body parser.
const router = Router()

router.use(opportunitiesRoutes)
router.use(internshipsRoutes)
router.use(fellowshipsRoutes)
router.use(ngosRoutes)
router.use(faqsRoutes)
router.use(contactRoutes)
router.use(meRoutes)
router.use(organizationsRoutes)
router.use(teamRoutes)
router.use(orgOpportunitiesRoutes)
router.use(filesRoutes)
router.use(adminRoutes)

export default router
