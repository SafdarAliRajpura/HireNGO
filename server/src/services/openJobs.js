import Job from '../models/Job.js'

// Listing open roles, shared by the jobs listing, the related roles on a role's page and the
// talent home's "Roles for you".

// Cards need only these NGO fields; a role's own page gets the whole NGO.
export const NGO_CARD_FIELDS = 'name slug city state verified'
// Lists leave out the long text that only a role's own page shows.
export const LIST_FIELDS = '-description -responsibilities -requirements -benefits -__v -createdAt -updatedAt'

export const SORTS = {
  newest: { postedAt: -1, _id: -1 },
  closing: { deadline: 1, _id: 1 },
}

/** Open roles whose deadline has not passed. */
export function openFilter() {
  return { status: 'open', deadline: { $gte: new Date() } }
}

/** One cause as it is, several as $in, so a single cause keeps its simple query. */
export function categoryFilter(categories) {
  return categories.length === 1 ? categories[0] : { $in: categories }
}

/**
 * A page of roles matching filter (start from openFilter()), as cards with their NGO, and how
 * many match in all: { items, total }.
 */
export async function findJobCards(filter, { sort = 'newest', skip = 0, limit }) {
  const [items, total] = await Promise.all([
    Job.find(filter)
      .sort(SORTS[sort])
      .skip(skip)
      .limit(limit)
      .select(LIST_FIELDS)
      .populate('ngo', NGO_CARD_FIELDS)
      .lean(),
    Job.countDocuments(filter),
  ])
  return { items, total }
}
