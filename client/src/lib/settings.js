import { settings } from '../data/settings.js'
import { NAME_MAX_LENGTH, newPasswordProblem, passwordRefusal, requestProblem } from './account.js'
import { sendJson } from './api.js'

// Account settings (docs/MVP_SPEC.md, 6.1 and 8.2): the checks their forms run before sending,
// their calls to the API and to the sign-in service (/api/v1/auth), and what a failure means.
// The server has the final say on every rule.

export const SECURITY_API = '/me/security'

/** A name as the server saves it: trimmed, with inner spaces collapsed to one. */
export function tidyName(value) {
  return value.trim().replace(/\s+/g, ' ')
}

/** The problem with a name, or null. */
export function nameProblem(value) {
  const name = tidyName(value)
  if (!name) return settings.details.name.errors.missing
  if (name.length > NAME_MAX_LENGTH) return settings.details.name.errors.tooLong
  return null
}

/** Saves the account's name; resolves to the account as /me gives it. */
export async function saveName(name) {
  return (await sendJson('/me', { name: tidyName(name) }, { method: 'PATCH' })).user
}

/** Checks the password form: { current, next } holds a message for each field with a problem. */
export function validatePasswordChange({ currentPassword, newPassword }) {
  const errors = {}
  if (!currentPassword) errors.current = settings.password.current.errors.missing
  const problem = newPasswordProblem(newPassword)
  if (problem) errors.next = problem
  else if (newPassword === currentPassword) errors.next = settings.password.next.same
  return errors
}

/**
 * Changes the password through the sign-in service. signOutOthers ends every other session;
 * this one carries on under a new cookie.
 */
export function changePassword({ currentPassword, newPassword, signOutOthers }) {
  return sendJson('/auth/change-password', { currentPassword, newPassword, revokeOtherSessions: signOutOthers })
}

/** A failed password change as { fields: { current, next }, message } (message about no field). */
export function passwordChangeFailure(error) {
  if (error.code === 'INVALID_PASSWORD') {
    return { fields: { current: settings.password.current.errors.wrong }, message: null }
  }
  const refusal = passwordRefusal(error)
  if (refusal) return { fields: { next: refusal }, message: null }
  return { fields: {}, message: requestProblem(error) }
}

/** Signs out one of the account's other devices; resolves to the devices left. */
export async function signOutDevice(sessionId) {
  return (await sendJson(`/me/sessions/${encodeURIComponent(sessionId)}`, undefined, { method: 'DELETE' })).sessions
}

/** A device's name for people, such as "Chrome on Windows". */
export function deviceName(session) {
  return settings.devices.name({ browser: session.browser ?? null, os: session.os ?? null })
}

/** Which picture suits a device: 'phone', 'tablet' or 'computer'. */
export function deviceKind(session) {
  if (session.os === 'iPhone' || session.os === 'Android') return 'phone'
  if (session.os === 'iPad') return 'tablet'
  return 'computer'
}

/** A failed sign-out of a device as a message; one already signed out counts as done. */
export function deviceFailure(error) {
  if (error.code === 'SESSION_NOT_FOUND') return null
  return requestProblem(error)
}
