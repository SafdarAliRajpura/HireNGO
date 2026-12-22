import mongoose from 'mongoose'

// Wrong passwords for one email address (docs/MVP_SPEC.md, 6.1), whether or not an account has
// it, so a locked address says nothing about who is registered. failures holds the times of the
// recent ones; lockedUntil is set when there are too many. MongoDB removes the record at
// expiresAt, once the failures and any lock have run out.
const signInFailureSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    failures: { type: [Date], default: [] },
    lockedUntil: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
  },
  { collection: 'signInFailures' },
)

signInFailureSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.model('SignInFailure', signInFailureSchema)
