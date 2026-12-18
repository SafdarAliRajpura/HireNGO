import { randomUUID } from 'node:crypto'
import { logger } from '../config/logger.js'
import { reportError } from '../config/monitoring.js'
import File from '../models/File.js'
import { contentDisposition } from '../utils/fileType.js'
import httpError from '../utils/httpError.js'
import { StorageError, deleteObject, objectLink, putObject } from './storage.js'

/** The fields to populate for a file shown to the app. */
export const FILE_FIELDS = 'name contentType size'

/** A file as the app sees it: { id, name, contentType, size }, or null. */
export function fileView(file) {
  if (!file?._id) return null
  return { id: String(file._id), name: file.name, contentType: file.contentType, size: file.size }
}

/** The HTTP error for a storage failure, keeping the cause for the log and Sentry. */
function storageProblem(error) {
  const problem =
    error instanceof StorageError && error.status === 503
      ? httpError(503, 'File uploads are not available right now. Please try again later.', { code: 'STORAGE_OFF' })
      : httpError(502, 'We could not reach file storage. Please try again.', { code: 'STORAGE_FAILED' })
  problem.cause = error
  return problem
}

/**
 * Stores the upload that readUpload put on req.upload and records it in the files collection.
 * Logos are served inline; every other file downloads. Returns the File document.
 */
export async function storeUpload(req, { purpose, organization = null, inline = false }) {
  const { bytes, type, size, name } = req.upload
  const storageKey = `${purpose}/${organization ?? req.user.id}/${randomUUID()}`
  try {
    await putObject(storageKey, bytes, { contentType: type, disposition: contentDisposition(name, { inline }) })
  } catch (error) {
    throw storageProblem(error)
  }
  try {
    return await File.create({ owner: req.user.id, organization, purpose, storageKey, name, contentType: type, size })
  } catch (error) {
    await deleteObject(storageKey).catch(() => {})
    throw error
  }
}

/**
 * Deletes a file's record and its bytes. A failure to delete the bytes is logged and reported,
 * not thrown: the record is gone, so nothing links to them any more.
 */
export async function removeFile(file) {
  if (!file) return
  await File.deleteOne({ _id: file._id })
  try {
    await deleteObject(file.storageKey)
  } catch (error) {
    logger.error({ err: error, fileId: String(file._id) }, 'Could not delete a file from storage')
    reportError(error)
  }
}

/** A link to the file that works for five minutes: { url, expiresAt }. */
export async function fileLink(file) {
  try {
    return await objectLink(file.storageKey)
  } catch (error) {
    throw storageProblem(error)
  }
}
