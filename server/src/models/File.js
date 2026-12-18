import mongoose from 'mongoose'
import { FILE_NAME_MAX_LENGTH, FILE_PURPOSES, FILE_STATUSES } from '../constants/files.js'

const { ObjectId } = mongoose.Schema.Types

// An uploaded file (docs/MVP_SPEC.md, 7.14). The bytes live in file storage under storageKey
// (services/storage.js); this record says whose it is and what it holds. Every file is private.
const fileSchema = new mongoose.Schema(
  {
    // The users collection belongs to the sign-in service, so this holds its _id without a ref.
    owner: { type: ObjectId, required: true },
    // For logos and verification documents.
    organization: { type: ObjectId, ref: 'Organization', default: null },
    purpose: { type: String, enum: FILE_PURPOSES, required: true },
    storageKey: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: FILE_NAME_MAX_LENGTH },
    contentType: { type: String, required: true },
    size: { type: Number, required: true, min: 1 },
    status: { type: String, enum: FILE_STATUSES, default: 'clean' },
    // For data exports.
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'files' },
)

fileSchema.index({ owner: 1 })
fileSchema.index({ status: 1 })

export default mongoose.model('File', fileSchema)
