// Fills the database with the sample NGOs and jobs, and the demo accounts: npm run seed (from
// server/ or the repo root). It replaces everything in the ngos and jobs collections, the sample
// organizations in the NGO directory and the demo accounts themselves, and touches nothing else.
import 'dotenv/config'
import mongoose from 'mongoose'
import { createAuth } from '../auth/auth.js'
import { connectDB } from '../config/db.js'
import { demoPasswordProblem, loadDemoAccounts } from './demoAccounts.js'
import { loadSampleData } from './sampleData.js'

async function seed() {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    throw new Error('Refusing to seed while NODE_ENV is production. Pass --force if you really mean it.')
  }

  await connectDB()
  const counts = await loadSampleData()
  console.log(`Seeded ${counts.ngos} NGOs and ${counts.jobs} jobs, and ${counts.organizations} NGOs in the directory.`)

  const problem = demoPasswordProblem(process.env.DEMO_PASSWORD)
  if (problem) {
    console.log(`Skipped the demo accounts: ${problem}`)
    return
  }
  const auth = createAuth({ db: mongoose.connection.db, client: mongoose.connection.getClient() })
  const emails = await loadDemoAccounts(auth, process.env.DEMO_PASSWORD)
  console.log(`Created ${emails.length} demo accounts: ${emails.join(', ')}. They log in with DEMO_PASSWORD.`)
}

seed()
  .catch((error) => {
    console.error(`Seeding failed: ${error.message}`)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
