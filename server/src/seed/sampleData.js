// Loads the sample NGOs and jobs into the connected database. Used by `npm run seed` and the tests.
// It replaces everything in the ngos and jobs collections, and the sample organizations it loaded
// before, and touches nothing else.
import { SAMPLE_CREATOR_ID } from '../constants/organizations.js'
import Job from '../models/Job.js'
import Ngo from '../models/Ngo.js'
import Organization from '../models/Organization.js'
import slugify from '../utils/slugify.js'
import { jobs } from './jobs.js'
import { ngos } from './ngos.js'

const DAY_MS = 24 * 60 * 60 * 1000
// The staff contact for the sample organizations. The .example domain cannot receive mail.
const SAMPLE_PHONE = '+91 20 4000 0000'

/**
 * A sample NGO as a verified organization for the directory, with the same slug. Its `verified`
 * flag is for the Ngo model, and the Organization model leaves it out.
 */
function sampleOrganization({ key, ...ngo }) {
  return {
    ...ngo,
    slug: key,
    phone: SAMPLE_PHONE,
    verification: { status: 'verified', reviewedAt: new Date() },
    createdBy: SAMPLE_CREATOR_ID,
  }
}

/**
 * Replaces the sample organizations. One whose slug a real organization has taken meanwhile is
 * left out rather than clash with it. Returns how many were loaded.
 */
async function loadSampleOrganizations() {
  await Organization.deleteMany({ createdBy: SAMPLE_CREATOR_ID })
  const taken = new Set(await Organization.find({ slug: { $in: ngos.map((ngo) => ngo.key) } }).distinct('slug'))
  const created = await Organization.insertMany(ngos.filter((ngo) => !taken.has(ngo.key)).map(sampleOrganization))
  return created.length
}

/** The last moment of the day `days` from now, so a role stays open all of its closing day. */
function endOfDayIn(days) {
  const date = new Date(Date.now() + days * DAY_MS)
  date.setHours(23, 59, 59, 999)
  return date
}

/** Returns { ngos, jobs, organizations }: how many of each were loaded. */
export async function loadSampleData() {
  await Promise.all([Job.deleteMany({}), Ngo.deleteMany({})])

  const createdNgos = await Ngo.insertMany(ngos.map(({ key, ...ngo }) => ({ ...ngo, slug: key })))
  const ngoIdByKey = new Map(createdNgos.map((ngo) => [ngo.slug, ngo._id]))

  const now = Date.now()
  const jobDocs = jobs.map(({ ngo, postedDaysAgo, closesInDays, ...job }) => {
    const ngoId = ngoIdByKey.get(ngo)
    if (!ngoId) throw new Error(`Job "${job.title}" names an unknown NGO: ${ngo}`)
    return {
      ...job,
      slug: slugify(`${job.title} ${ngo}`),
      ngo: ngoId,
      postedAt: new Date(now - postedDaysAgo * DAY_MS),
      deadline: endOfDayIn(closesInDays),
    }
  })
  await Job.insertMany(jobDocs)

  // Builds the indexes declared in the models (unique slugs, listing indexes).
  await Promise.all([Ngo.syncIndexes(), Job.syncIndexes()])
  const organizations = await loadSampleOrganizations()

  return { ngos: createdNgos.length, jobs: jobDocs.length, organizations }
}
