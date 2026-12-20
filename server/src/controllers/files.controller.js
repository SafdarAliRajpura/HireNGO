import mongoose from 'mongoose'
import { STAFF_ROLES } from '../constants/accounts.js'
import File from '../models/File.js'
import Membership from '../models/Membership.js'
import { fileLink } from '../services/files.js'
import { readLocalLink, storageMode } from '../services/storage.js'
import httpError from '../utils/httpError.js'

// The organization files HireNGO staff open to review a verification.
const STAFF_PURPOSES = ['verification', 'logo']

const isStaff = (user) => user.accountType === 'staff' && STAFF_ROLES.includes(user.staffRole)

/**
 * The file in :fileId, when the caller may see it: a member of its organization or, for a
 * personal file, its owner. Staff may also see an organization's logo and verification
 * documents. Anyone else gets 404, as if it did not exist.
 */
async function visibleFile(req) {
  const notFound = httpError(404, 'No such file.')
  if (!mongoose.isValidObjectId(req.params.fileId)) throw notFound

  const file = await File.findById(req.params.fileId).lean()
  if (!file) throw notFound
  const allowed = file.organization
    ? (isStaff(req.user) && STAFF_PURPOSES.includes(file.purpose)) ||
      (await Membership.exists({ organization: file.organization, user: req.user.id }))
    : String(file.owner) === req.user.id
  if (!allowed) throw notFound
  return file
}

/**
 * GET /api/v1/files/:fileId/link (signed in)
 * Returns { url, expiresAt }: a link to the file that works for five minutes.
 */
export async function getFileLink(req, res) {
  const link = await fileLink(await visibleFile(req))
  res.set('Cache-Control', 'no-store')
  res.json(link)
}

/**
 * GET /api/v1/files/:fileId/open (signed in)
 * Redirects to a five-minute link, so the app can use a plain link or <img src> for a file.
 */
export async function openFile(req, res) {
  const { url } = await fileLink(await visibleFile(req))
  res.set('Cache-Control', 'no-store')
  res.redirect(302, url)
}

/**
 * GET /api/v1/files/local/:token (the link itself is the permission)
 * Serves a file kept in memory, in tests and in development without file storage. 404 when the
 * link is wrong or has expired, and always when files are stored elsewhere.
 */
export function serveLocalFile(req, res) {
  const object = storageMode() === 'memory' ? readLocalLink(req.params.token) : null
  if (!object) throw httpError(404, 'This link has expired. Go back and open the file again.')
  res.set({
    'Content-Type': object.contentType,
    'Content-Disposition': object.disposition,
    'Cache-Control': 'private, no-store',
  })
  res.send(object.body)
}
