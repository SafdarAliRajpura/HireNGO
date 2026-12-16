// Fills the database with the sample NGOs and jobs: npm run seed (from server/ or the repo root).
// It replaces everything in the ngos and jobs collections and touches nothing else.
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import Job from '../models/Job.js'
import Ngo from '../models/Ngo.js'
import slugify from '../utils/slugify.js'
import { jobs } from './jobs.js'
import { ngos } from './ngos.js'

const DAY_MS = 24 * 60 * 60 * 1000

/** The last moment of the day `days` from now, so a role stays open all of its closing day. */
function endOfDayIn(days) {
  const date = new Date(Date.now() + days * DAY_MS)
  date.setHours(23, 59, 59, 999)
  return date
}

async function seed() {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    throw new Error('Refusing to seed while NODE_ENV is production. Pass --force if you really mean it.')
  }

  await connectDB()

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

  console.log(`Seeded ${createdNgos.length} NGOs and ${jobDocs.length} jobs.`)
}

seed()
  .catch((error) => {
    console.error(`Seeding failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
