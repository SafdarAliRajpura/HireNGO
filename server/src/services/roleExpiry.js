import mongoose from 'mongoose'
import { appUrl } from '../config/appUrl.js'
import { logger } from '../config/logger.js'
import { reportError } from '../config/monitoring.js'
import { OPPORTUNITY_ACTIONS } from '../constants/jobOptions.js'
import { roleExpired } from '../emails/roleExpiry.js'
import Membership from '../models/Membership.js'
import Opportunity from '../models/Opportunity.js'
import Organization from '../models/Organization.js'
import { recordSystemAudit, usersById } from './audit.js'
import { sendEmail } from './mailer.js'

// Closing roles at their deadline (docs/MVP_SPEC.md, the status table in section 2 and N-15).
// The listing hides a role from the moment its deadline passes; this job then closes it for good,
// so the NGO's roles page, the audit log and saved lists say so too, and tells its creator.

const HOUR_MS = 60 * 60 * 1000
// The first run waits a little after the server starts, so it never slows the start.
const FIRST_RUN_MS = 30 * 1000
const BATCH = 100
const STILL_OPEN = ['open', 'paused']

/**
 * Closes one role found past its deadline, if nothing changed it meanwhile: closed with the reason
 * `deadline`, out of search, with an audit entry in the same transaction. closedAt is the deadline
 * itself, when it stopped taking applications, even if the server was asleep then. Returns the
 * closed role, or null when another request moved or edited it first.
 */
async function closeRole(found) {
  let closed = null
  await mongoose.connection.transaction(async (session) => {
    closed = await Opportunity.findOneAndUpdate(
      { _id: found._id, status: found.status, deadline: found.deadline },
      { $set: { status: 'closed', listed: false, closedAt: found.deadline, closedReason: 'deadline' } },
      { session, returnDocument: 'after', lean: true },
    )
    if (!closed) return
    await recordSystemAudit(
      {
        action: OPPORTUNITY_ACTIONS.expire,
        target: { kind: 'opportunity', id: closed._id },
        data: { title: closed.title, from: found.status, to: 'closed', deadline: found.deadline },
      },
      { session },
    )
  })
  return closed
}

/**
 * Emails the person who posted the role, while they are on the team; if they have left it, the
 * organization's owner instead. Nobody is emailed for a suspended or closed organization, or for
 * a sample role. A failed email is logged by the mailer and does not stop the job.
 */
async function tellCreator(role) {
  const org = await Organization.findById(role.organization, 'name status').lean()
  if (!org || org.status !== 'active') return
  const members = await Membership.find(
    { organization: org._id, $or: [{ user: role.createdBy }, { role: 'owner' }] },
    { user: 1, role: 1 },
  ).lean()
  const member =
    members.find((item) => String(item.user) === String(role.createdBy)) ?? members.find((item) => item.role === 'owner')
  if (!member) return
  const user = (await usersById([member.user])).get(String(member.user))
  if (!user?.email) return
  try {
    await sendEmail(roleExpired({ user, org, role, appUrl: appUrl() }))
  } catch {
    // Already logged and reported by the mailer.
  }
}

/**
 * Closes every open or paused role whose deadline has passed, the oldest deadline first, and
 * tells each one's creator. Returns { closed }: how many it closed.
 */
export async function closeExpiredRoles(now = new Date()) {
  let closed = 0
  for (;;) {
    const due = await Opportunity.find({ status: { $in: STILL_OPEN }, deadline: { $lt: now } }, { status: 1, deadline: 1 })
      .sort({ deadline: 1, _id: 1 })
      .limit(BATCH)
      .lean()
    let closedNow = 0
    for (const found of due) {
      const role = await closeRole(found)
      if (!role) continue
      closedNow += 1
      await tellCreator(role)
    }
    closed += closedNow
    // A short batch was the last; a full one that closed nothing means others are moving them.
    if (due.length < BATCH || closedNow === 0) return { closed }
  }
}

/**
 * Runs closeExpiredRoles soon after the server starts and then every hour, one run at a time. A
 * run that fails is logged and reported, and the next one tries again. Returns a function that
 * stops it. Where the host puts the server to sleep, roles close at the first run after it wakes.
 */
export function startRoleExpiry({ everyMs = HOUR_MS, firstRunMs = FIRST_RUN_MS } = {}) {
  let running = false

  async function run() {
    if (running) return
    running = true
    try {
      const { closed } = await closeExpiredRoles()
      if (closed > 0) logger.info({ closed }, 'Closed roles whose deadline passed')
    } catch (error) {
      logger.error({ err: error }, 'Could not close roles whose deadline passed')
      reportError(error)
    } finally {
      running = false
    }
  }

  const first = setTimeout(run, firstRunMs)
  const every = setInterval(run, everyMs)
  // Neither timer keeps the process alive on its own.
  first.unref()
  every.unref()
  return () => {
    clearTimeout(first)
    clearInterval(every)
  }
}
