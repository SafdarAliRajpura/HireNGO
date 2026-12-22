import Opportunity from '../models/Opportunity.js'
import { isPublic } from './publicNgos.js'

// Keeps each role's copies of its organization in step with it (docs/MVP_SPEC.md, 7.6): whether
// it may be listed, and the name search matches.

/**
 * Lists the organization's open roles while it is active and verified, and unlists them
 * otherwise. Call it after a change to the organization's status or verification.
 */
export async function syncListing(org, { session } = {}) {
  await Opportunity.updateMany({ organization: org._id, status: 'open' }, { $set: { listed: isPublic(org) } }, { session })
}

/** Copies the organization's name onto its roles. Call it after a rename. */
export async function syncOrganizationName(org, { session } = {}) {
  await Opportunity.updateMany({ organization: org._id }, { $set: { organizationName: org.name } }, { session })
}
