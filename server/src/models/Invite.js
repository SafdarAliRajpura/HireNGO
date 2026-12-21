import mongoose from 'mongoose'
import { INVITE_ROLES } from '../constants/team.js'

const { ObjectId } = mongoose.Schema.Types

// An invitation to join an organization's team (docs/MVP_SPEC.md, 7.5). Only a hash of the link's
// token is stored, so the link cannot be rebuilt from the database. An invite is open until it is
// accepted, revoked or past expiresAt; resending it makes a new token and a new expiry.
const inviteSchema = new mongoose.Schema(
  {
    organization: { type: ObjectId, ref: 'Organization', required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: INVITE_ROLES, required: true },
    tokenHash: { type: String, required: true, unique: true },
    // The users collection belongs to the sign-in service, so these hold its _id without a ref.
    invitedBy: { type: ObjectId, required: true },
    sentAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
    acceptedBy: { type: ObjectId, default: null },
    revokedAt: { type: Date, default: null },
    revokedBy: { type: ObjectId, default: null },
  },
  { timestamps: true, collection: 'invites' },
)

inviteSchema.index({ organization: 1, email: 1 })

export default mongoose.model('Invite', inviteSchema)
