import mongoose from 'mongoose'
import AuditLog from '../models/AuditLog.js'

/**
 * Adds an audit entry for what the signed-in person just did: who (and as what), the action,
 * its target ({ kind, id }), the data that explains it, the IP address and the time. Pass the
 * transaction's session so the entry is written with the change it records.
 */
export async function recordAudit(req, { action, target, data = {} }, { session } = {}) {
  const [entry] = await AuditLog.create(
    [
      {
        actor: req.user.id,
        actorRole: req.user.staffRole ?? req.membership?.role ?? req.user.accountType,
        action,
        target,
        data,
        ip: req.ip ?? null,
        at: new Date(),
      },
    ],
    { session },
  )
  return entry
}

/**
 * Saves an audit entry for something HireNGO does on its own, with no person behind it, such as
 * the hourly job closing a role at its deadline. Its actor is empty and its actorRole 'system'.
 */
export async function recordSystemAudit({ action, target, data = {} }, { session } = {}) {
  const [entry] = await AuditLog.create(
    [{ actor: null, actorRole: 'system', action, target, data, ip: null, at: new Date() }],
    { session },
  )
  return entry
}

/** The names of users by id, as a Map from the id's string to { name, email }. */
export async function usersById(ids) {
  const unique = [...new Set(ids.filter(Boolean).map(String))]
  if (unique.length === 0) return new Map()
  const users = await mongoose.connection.db
    .collection('users')
    .find({ _id: { $in: unique.map((id) => new mongoose.Types.ObjectId(id)) } }, { projection: { name: 1, email: 1 } })
    .toArray()
  return new Map(users.map((user) => [String(user._id), { name: user.name ?? '', email: user.email }]))
}
