import { Router } from 'express'
import { getFileLink, openFile, serveLocalFile } from '../controllers/files.controller.js'
import { requireUser } from '../middleware/auth.js'

const router = Router()

router.get('/files/local/:token', serveLocalFile)
router.get('/files/:fileId/link', requireUser, getFileLink)
router.get('/files/:fileId/open', requireUser, openFile)

export default router
