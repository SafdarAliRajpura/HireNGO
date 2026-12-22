import { SAMPLE_CREATOR_ID } from '../../src/constants/organizations.js'
import Opportunity from '../../src/models/Opportunity.js'
import Organization from '../../src/models/Organization.js'
import slugify from '../../src/utils/slugify.js'

export const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Adds a role to the organization with this slug: by default an open, listed volunteer role in its
 * first cause, published now and closing in ten days. `fields` overrides any of that.
 */
export async function addRole(orgSlug, fields = {}) {
  const org = await Organization.findOne({ slug: orgSlug }).lean()
  const title = fields.title ?? 'Reading Buddy'
  return Opportunity.create({
    title,
    slug: slugify(`${title} ${orgSlug}`),
    organization: org._id,
    organizationName: org.name,
    category: org.causes[0],
    type: 'volunteer',
    commitment: 'flexible',
    mode: 'remote',
    summary: 'A role made for a test.',
    applyEmail: 'apply@test.example',
    status: 'open',
    listed: true,
    publishedAt: new Date(),
    deadline: new Date(Date.now() + 10 * DAY_MS),
    createdBy: SAMPLE_CREATOR_ID,
    ...fields,
  })
}
