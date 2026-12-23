import Opportunity from '../models/Opportunity.js'
import slugify from '../utils/slugify.js'

// Long enough for a full title and the organization's slug.
const SLUG_MAX_LENGTH = 100

/**
 * A free address for a role: its title and the organization's slug, so "Reading Buddy" at
 * seva-trust gives reading-buddy-seva-trust, or reading-buddy-seva-trust-2 when that is taken.
 * except is the role's own id when it is getting a new address: its old one counts as free.
 */
export async function freeRoleSlug(title, org, { except } = {}) {
  const base = slugify(`${title} ${org.slug}`).slice(0, SLUG_MAX_LENGTH).replace(/-+$/, '') || 'role'
  const others = except ? { _id: { $ne: except } } : {}
  for (let n = 1; n < 50; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`
    if (!(await Opportunity.exists({ slug, ...others }))) return slug
  }
  return `${base}-${Date.now().toString(36)}`
}
