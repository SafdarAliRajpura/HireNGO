import mongoose from 'mongoose'

const { ObjectId, Mixed } = mongoose.Schema.Types

// Entries are kept for two years, then MongoDB removes them.
const KEPT_FOR_SECONDS = 2 * 365 * 24 * 60 * 60

// One staff action, or one change to an NGO team's roles (docs/MVP_SPEC.md, 7.13 and C8). Entries
// are only ever added: every query that would change or delete one throws.
const auditLogSchema = new mongoose.Schema(
  {
    // The users collection belongs to the sign-in service, so this holds its _id without a ref.
    // Empty for what HireNGO does on its own, such as closing a role at its deadline.
    actor: { type: ObjectId, default: null },
    // Such as 'moderator' or 'owner', or 'system' when actor is empty.
    actorRole: { type: String, required: true },
    // Such as 'organization.verify'.
    action: { type: String, required: true },
    target: {
      kind: { type: String, required: true },
      id: { type: ObjectId, required: true },
    },
    // The changed fields, before and after, and anything else the action needs to explain itself.
    data: { type: Mixed, default: () => ({}) },
    ip: { type: String, default: null },
    at: { type: Date, default: Date.now },
  },
  { collection: 'auditLogs', versionKey: false },
)

auditLogSchema.index({ at: 1 }, { expireAfterSeconds: KEPT_FOR_SECONDS })
auditLogSchema.index({ actor: 1, at: -1 })
auditLogSchema.index({ 'target.id': 1, at: -1 })

function refuse() {
  throw new Error('Audit entries cannot be changed or deleted.')
}

const CHANGES = [
  'updateOne',
  'updateMany',
  'replaceOne',
  'findOneAndUpdate',
  'findOneAndReplace',
  'findOneAndDelete',
  'deleteOne',
  'deleteMany',
]
auditLogSchema.pre(CHANGES, { document: false, query: true }, refuse)
auditLogSchema.pre(['updateOne', 'deleteOne'], { document: true, query: false }, refuse)
auditLogSchema.pre('save', function refuseResave() {
  if (!this.isNew) refuse()
})

export default mongoose.model('AuditLog', auditLogSchema)
