// Loads the sample NGOs and their roles into the connected database. Used by `npm run seed` and
// the tests. It replaces the sample organizations and roles it loaded before, drops the ngos and
// jobs collections from before roles moved to organizations, and touches nothing else.
import mongoose from 'mongoose'
import { SAMPLE_CREATOR_ID } from '../constants/organizations.js'
import Opportunity from '../models/Opportunity.js'
import Organization from '../models/Organization.js'
import { istDateOf } from '../utils/istDate.js'
import slugify from '../utils/slugify.js'
import { opportunities } from './opportunities.js'
import { organizations } from './organizations.js'

const DAY_MS = 24 * 60 * 60 * 1000
// The staff contact for the sample organizations. The .example domain cannot receive mail.
const SAMPLE_PHONE = '+91 20 4000 0000'
// Where roles and their NGOs lived before docs/MVP_SPEC.md, 7.16.
const OLD_COLLECTIONS = ['ngos', 'jobs']

/** A sample NGO as a verified organization for the directory, with its key as the slug. */
function sampleOrganization({ key, ...org }) {
  return {
    ...org,
    slug: key,
    phone: SAMPLE_PHONE,
    verification: { status: 'verified', reviewedAt: new Date() },
    createdBy: SAMPLE_CREATOR_ID,
  }
}

/**
 * Replaces the sample organizations. One whose slug a real organization has taken meanwhile is
 * left out rather than clash with it. Returns the ones loaded.
 */
async function loadSampleOrganizations() {
  await Organization.deleteMany({ createdBy: SAMPLE_CREATOR_ID })
  const keys = organizations.map((org) => org.key)
  const taken = new Set(await Organization.find({ slug: { $in: keys } }).distinct('slug'))
  return Organization.insertMany(organizations.filter((org) => !taken.has(org.key)).map(sampleOrganization))
}

/** The last moment of the day `days` from now, so a role stays open all of its closing day. */
function endOfDayIn(days) {
  const date = new Date(Date.now() + days * DAY_MS)
  date.setHours(23, 59, 59, 999)
  return date
}

/** The first of the month on or after the day `days` from now, in India: "2027-03-01". */
function cohortStart(days, now) {
  const [year, month, day] = istDateOf(new Date(now + days * DAY_MS)).split('-').map(Number)
  const [startYear, startMonth] = day === 1 ? [year, month] : month === 12 ? [year + 1, 1] : [year, month + 1]
  return `${startYear}-${String(startMonth).padStart(2, '0')}-01`
}

/** Drops the collections from before roles moved to organizations, where they still exist. */
async function dropOldCollections() {
  const { db } = mongoose.connection
  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((collection) => collection.name)
  await Promise.all(OLD_COLLECTIONS.filter((name) => names.includes(name)).map((name) => db.dropCollection(name)))
}

/**
 * An open, listed sample role of `org`, published `publishedDaysAgo` days ago and closing
 * `closesInDays` days from now. Applications go to the organization's sample address. A
 * fellowship's cohort starts on the first of the month after `startsInDays` from now.
 */
function sampleOpportunity({ organization: key, publishedDaysAgo, closesInDays, startsInDays, ...role }, org, now) {
  return {
    ...role,
    ...(role.fellowship && { fellowship: { ...role.fellowship, startDate: cohortStart(startsInDays, now) } }),
    slug: slugify(`${role.title} ${key}`),
    organization: org._id,
    organizationName: org.name,
    requiresCv: role.type === 'job' || role.type === 'fellowship',
    applyEmail: org.email,
    status: 'open',
    listed: true,
    publishedAt: new Date(now - publishedDaysAgo * DAY_MS),
    deadline: endOfDayIn(closesInDays),
    createdBy: SAMPLE_CREATOR_ID,
  }
}

/** Returns { organizations, opportunities }: how many of each were loaded. */
export async function loadSampleData() {
  await dropOldCollections()
  await Opportunity.deleteMany({ createdBy: SAMPLE_CREATOR_ID })
  const loaded = await loadSampleOrganizations()
  const orgByKey = new Map(loaded.map((org) => [org.slug, org]))
  const keys = new Set(organizations.map((org) => org.key))

  const now = Date.now()
  const docs = []
  for (const role of opportunities) {
    if (!keys.has(role.organization)) {
      throw new Error(`Role "${role.title}" names an unknown organization: ${role.organization}`)
    }
    // An organization left out because a real one has its slug brings no roles.
    const org = orgByKey.get(role.organization)
    if (org) docs.push(sampleOpportunity(role, org, now))
  }
  await Opportunity.insertMany(docs)

  // Builds the indexes declared in the model (unique slugs, listing indexes).
  await Opportunity.syncIndexes()
  return { organizations: loaded.length, opportunities: docs.length }
}
