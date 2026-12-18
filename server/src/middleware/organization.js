import mongoose from 'mongoose'
import Membership from '../models/Membership.js'
import Organization from '../models/Organization.js'
import httpError from '../utils/httpError.js'

const READ_METHODS = ['GET', 'HEAD']

/**
 * After requireUser: the caller must belong to the organization in :orgId, in one of roles
 * (any role when roles is left out). Puts req.organization and req.membership in place.
 * Anyone else gets 404, so the organization is never confirmed to exist (spec N-16). A suspended
 * or closed organization can only be read (403 ORGANIZATION_NOT_ACTIVE).
 */
export function requireMember(roles) {
  return async function checkMember(req, res, next) {
    const { orgId } = req.params
    const notFound = httpError(404, 'No such organization.')
    if (!mongoose.isValidObjectId(orgId)) throw notFound

    const membership = await Membership.findOne({ organization: orgId, user: req.user.id }).lean()
    if (!membership) throw notFound
    if (roles && !roles.includes(membership.role)) {
      const who = roles.includes('admin') ? 'owners and admins' : 'the owner'
      throw httpError(403, `Only ${who} can do this.`, { code: 'FORBIDDEN' })
    }

    const organization = await Organization.findById(orgId)
    if (!organization) throw notFound
    if (organization.status !== 'active' && !READ_METHODS.includes(req.method)) {
      throw httpError(403, 'This organization is suspended or closed, so it can only be read.', { code: 'ORGANIZATION_NOT_ACTIVE' })
    }
    req.membership = membership
    req.organization = organization
    next()
  }
}
