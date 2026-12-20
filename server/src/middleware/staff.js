import { STAFF_ROLES } from '../constants/accounts.js'
import httpError from '../utils/httpError.js'

/**
 * After requireUser: only HireNGO staff get through. Any other account gets the same 404 as a
 * path that does not exist, so the admin API is never confirmed to be there (spec A-02). With
 * roles, staff in other roles get 403 FORBIDDEN (spec A-08).
 *
 *   router.post('/admin/verifications/:orgId/approve', requireUser, requireStaff(DECIDING_STAFF_ROLES), approve)
 */
export function requireStaff(roles) {
  return function checkStaff(req, res, next) {
    if (req.user?.accountType !== 'staff' || !STAFF_ROLES.includes(req.user.staffRole)) {
      throw httpError(404, `Not found: ${req.originalUrl}`)
    }
    if (roles && !roles.includes(req.user.staffRole)) {
      throw httpError(403, 'Only moderators can make this decision.', { code: 'FORBIDDEN' })
    }
    next()
  }
}
