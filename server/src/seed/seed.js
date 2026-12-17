// Fills the database with the sample NGOs and jobs: npm run seed (from server/ or the repo root).
// It replaces everything in the ngos and jobs collections and touches nothing else.
import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import { loadSampleData } from './sampleData.js'

async function seed() {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    throw new Error('Refusing to seed while NODE_ENV is production. Pass --force if you really mean it.')
  }

  await connectDB()
  const counts = await loadSampleData()
  console.log(`Seeded ${counts.ngos} NGOs and ${counts.jobs} jobs.`)
}

seed()
  .catch((error) => {
    console.error(`Seeding failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
