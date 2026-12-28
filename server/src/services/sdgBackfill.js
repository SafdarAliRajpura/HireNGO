import { ROLE_SDGS_MAX, sdgsForCauses } from '../constants/sdgs.js'
import Opportunity from '../models/Opportunity.js'
import Organization from '../models/Organization.js'

// Organizations and roles from before goals existed have none. Each starts with the goals its
// causes work towards, which its NGO can change; a role without a cause yet (a draft) takes its
// organization's. It runs as the server starts and finds nothing to do once every one has goals.

const NO_GOALS = { $or: [{ sdgs: { $exists: false } }, { sdgs: { $size: 0 } }] }

/** Gives goals to every organization and role without any. Returns how many of each it changed. */
export async function backfillSdgs() {
  const orgs = await Organization.find(NO_GOALS).select('causes').lean()
  if (orgs.length > 0) {
    await Organization.bulkWrite(
      orgs.map((org) => ({
        updateOne: { filter: { _id: org._id }, update: { $set: { sdgs: sdgsForCauses(org.causes) } } },
      })),
      // Not a change the NGO made, so its "last changed" times stay as they were.
      { timestamps: false },
    )
  }

  const roles = await Opportunity.find(NO_GOALS).select('category organization').lean()
  if (roles.length > 0) {
    const owners = await Organization.find({ _id: { $in: [...new Set(roles.map((role) => String(role.organization)))] } })
      .select('sdgs')
      .lean()
    const goalsOf = new Map(owners.map((org) => [String(org._id), org.sdgs ?? []]))
    const updates = roles
      .map((role) => ({
        role,
        sdgs: role.category
          ? sdgsForCauses([role.category], ROLE_SDGS_MAX)
          : (goalsOf.get(String(role.organization)) ?? []).slice(0, ROLE_SDGS_MAX),
      }))
      .filter(({ sdgs }) => sdgs.length > 0)
    if (updates.length > 0) {
      await Opportunity.bulkWrite(
        updates.map(({ role, sdgs }) => ({ updateOne: { filter: { _id: role._id }, update: { $set: { sdgs } } } })),
        { timestamps: false },
      )
    }
    return { organizations: orgs.length, roles: updates.length }
  }
  return { organizations: orgs.length, roles: 0 }
}
