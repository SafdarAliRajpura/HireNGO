import mongoose from 'mongoose'

const { ObjectId } = mongoose.Schema.Types

// A role a job seeker or volunteer saved (docs/MVP_SPEC.md, 7.10). One per person and role;
// the role stays saved after it closes, so the list can show it as closed.
const savedOpportunitySchema = new mongoose.Schema(
  {
    // The users collection belongs to the sign-in service, so this holds its _id without a ref.
    user: { type: ObjectId, required: true },
    opportunity: { type: ObjectId, ref: 'Opportunity', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'savedOpportunities' },
)

savedOpportunitySchema.index({ user: 1, opportunity: 1 }, { unique: true })
savedOpportunitySchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('SavedOpportunity', savedOpportunitySchema)
