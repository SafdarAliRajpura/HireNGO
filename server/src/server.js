import './instrument.js'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { createAuth } from './auth/auth.js'
import { connectDB } from './config/db.js'
import { closeHttpServer, tuneHttpServer } from './config/httpServer.js'
import { closeMonitoring, reportError } from './config/monitoring.js'
import { readClientBuild } from './middleware/serveClient.js'
import { contactInbox, emailDelivery } from './services/mailer.js'
import { startRoleExpiry } from './services/roleExpiry.js'
import { moveInternshipCommitments } from './services/internshipBackfill.js'
import { backfillSdgs } from './services/sdgBackfill.js'
import { storageMode } from './services/storage.js'

const PORT = process.env.PORT || 5000

const EMAIL_STATUS = {
  brevo: 'Email: sent through Brevo',
  log: 'Email: printed to this log, not sent (set BREVO_API_KEY and EMAIL_FROM to send it)',
  off: 'Email is off: set BREVO_API_KEY and EMAIL_FROM, or sign-up and password emails cannot be sent',
}
const STORAGE_STATUS = {
  s3: 'Files: stored in the STORAGE_BUCKET bucket',
  memory: 'Files: kept in memory until the API restarts (set the STORAGE_* settings to store them)',
  off: 'File storage is off: set the STORAGE_* settings, or NGO logos and documents cannot be uploaded',
}
const CONTACT_STATUS = {
  copied: 'Contact messages: saved for staff and copied to the CONTACT_INBOX address',
  saved: 'Contact messages: saved for staff at /admin/contact (set CONTACT_INBOX to email the team a copy too)',
}
const CLIENT_DIST = fileURLToPath(new URL('../../client/dist', import.meta.url))

/** In production the API also serves the React build; in development Vite serves the app. */
function loadClient() {
  if (process.env.NODE_ENV !== 'production') return undefined
  const client = readClientBuild(CLIENT_DIST)
  if (!client) {
    throw new Error(`The client build is missing at ${CLIENT_DIST}. Run npm run build from the repository root.`)
  }
  return client
}

/** Logs why the server could not start, reports it, and exits. */
async function fail(prefix, error) {
  console.error(`${prefix}: ${error.message}`)
  reportError(error)
  await closeMonitoring()
  process.exit(1)
}

async function start() {
  let client
  try {
    client = loadClient()
  } catch (error) {
    return fail('Failed to start', error)
  }

  try {
    await connectDB()
  } catch (error) {
    return fail('Failed to connect to MongoDB', error)
  }

  // NGOs and roles from before UN goals existed get the ones their causes work towards. A failure
  // is reported but does not stop the server; the next start tries again.
  try {
    const filled = await backfillSdgs()
    if (filled.organizations || filled.roles) {
      console.log(`UN goals: gave ${filled.organizations} organizations and ${filled.roles} roles their causes' goals`)
    }
  } catch (error) {
    console.error(`Could not fill in UN goals: ${error.message}`)
    reportError(error)
  }

  // Roles posted as an 'internship' commitment, before internships were their own kind, become
  // internships. As above, a failure is reported and tried again at the next start.
  try {
    const moved = await moveInternshipCommitments()
    if (moved) console.log(`Internships: moved ${moved} roles from the internship commitment to the internship type`)
  } catch (error) {
    console.error(`Could not move internship roles: ${error.message}`)
    reportError(error)
  }

  let app
  try {
    // The sign-in service shares Mongoose's connection (and its client, for transactions).
    const auth = createAuth({ db: mongoose.connection.db, client: mongoose.connection.getClient() })
    app = createApp({ auth, client })
  } catch (error) {
    return fail('Failed to start', error)
  }

  const delivery = emailDelivery()
  if (delivery === 'off') console.warn(EMAIL_STATUS.off)
  else console.log(EMAIL_STATUS[delivery])
  const files = storageMode()
  if (files === 'off') console.warn(STORAGE_STATUS.off)
  else console.log(STORAGE_STATUS[files])
  console.log(contactInbox() ? CONTACT_STATUS.copied : CONTACT_STATUS.saved)

  // Express 5 passes listen errors (such as a port already in use) to this callback.
  const server = app.listen(PORT, (error) => {
    if (error) {
      console.error(`Failed to start server on port ${PORT}: ${error.message}`)
      process.exit(1)
    }
    console.log(`Server listening on http://localhost:${PORT}`)
  })
  tuneHttpServer(server)
  // Every hour, roles whose deadline passed close (reason `deadline`) and their creators hear.
  const stopRoleExpiry = startRoleExpiry()

  async function shutdown(signal) {
    console.log(`${signal} received, shutting down...`)
    stopRoleExpiry()
    try {
      await closeHttpServer(server)
      await mongoose.connection.close()
      await closeMonitoring()
    } finally {
      process.exit(0)
    }
  }

  process.once('SIGINT', () => shutdown('SIGINT'))
  process.once('SIGTERM', () => shutdown('SIGTERM'))
}

start()
