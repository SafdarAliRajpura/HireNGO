import express from 'express'
import { FILE_NAME_MAX_LENGTH } from '../constants/files.js'
import { cleanFileName, detectFileType } from '../utils/fileType.js'
import httpError from '../utils/httpError.js'

const MB = 1024 * 1024
const TYPE_NAMES = { 'application/pdf': 'PDF', 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WebP' }

/** "PDF, JPG or PNG" */
function typeList(types) {
  const names = types.map((type) => TYPE_NAMES[type])
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]
}

/**
 * Reads one uploaded file sent as the raw request body, with its name in the X-File-Name header
 * (URL-encoded). It must be at most maxBytes and, by its first bytes, one of types. Puts
 * { bytes, type, name, size } on req.upload. Refuses with 413 FILE_TOO_LARGE, 415
 * UNSUPPORTED_FILE_TYPE or 400 FILE_MISSING.
 *
 *   router.put('/orgs/:orgId/logo', ..., readUpload({ maxBytes: LOGO_MAX_BYTES, types: LOGO_TYPES }), putLogo)
 */
export default function readUpload({ maxBytes, types }) {
  const readBody = express.raw({ type: () => true, limit: maxBytes })
  const sizeText = `${Math.round(maxBytes / MB)} MB`

  return function upload(req, res, next) {
    readBody(req, res, (error) => {
      if (error?.type === 'entity.too.large') {
        return next(httpError(413, `This file is larger than ${sizeText}. Choose a smaller one.`, { code: 'FILE_TOO_LARGE' }))
      }
      if (error) return next(error)

      const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
      if (bytes.length === 0) return next(httpError(400, 'Choose a file to upload.', { code: 'FILE_MISSING' }))

      const type = detectFileType(bytes)
      if (!types.includes(type)) {
        return next(
          httpError(415, `This file is not a ${typeList(types)}. Choose a ${typeList(types)} file.`, {
            code: 'UNSUPPORTED_FILE_TYPE',
          }),
        )
      }
      req.upload = { bytes, type, size: bytes.length, name: cleanFileName(req.get('x-file-name'), type, FILE_NAME_MAX_LENGTH) }
      next()
    })
  }
}
