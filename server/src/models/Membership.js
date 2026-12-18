import mongoose from 'mongoose'
import { MEMBER_ROLES } from '../constants/organizations.js'

const { ObjectId } = mongoose.Schema.Types

// Who belongs to which organization, and as what (docs/MVP_SPEC.md, 7.4). A person belongs to
// at most one organization in the MVP; each organization has exactly one owner.
const membershipSchema = new mongoose.Schema(
  {
    organization: { type: ObjectId, ref: 'Organization', required: true },
    // The users collection belongs to the sign-in service, so this holds its _id without a ref.
    user: { type: ObjectId, required: true, unique: true },
    role: { type: String, enum: MEMBER_ROLES, required: true },
    invitedBy: { type: ObjectId, default: null },
  },
  { timestamps: true, collection: 'memberships' },
)

membershipSchema.index({ organization: 1, role: 1 })

export default mongoose.model('Membership', membershipSchema)
