import { randomBytes } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { mongodbAdapter } from 'better-auth/adapters/mongodb'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { ObjectId } from 'mongodb'
import { haveIBeenPwned } from 'better-auth/plugins/haveibeenpwned'
import { twoFactor } from 'better-auth/plugins/two-factor'
import { z } from 'zod'
import { appUrl as siteUrl } from '../config/appUrl.js'
import { logger } from '../config/logger.js'
import { reportError } from '../config/monitoring.js'
import {
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  SESSION_DAYS,
  SIGN_UP_ACCOUNT_TYPES,
  STAFF_ROLES,
  STAFF_SESSION_HOURS,
  USER_STATUSES,
} from '../constants/accounts.js'
import { currentConsents } from '../constants/legal.js'
import { CLIENT_IP_HEADER } from '../middleware/forwardClientIp.js'
import { sendEmail } from '../services/mailer.js'
import { clearFailures, lockedMinutes, recordFailure } from '../services/signInLock.js'
import * as emails from './emails.js'

export const AUTH_BASE_PATH = '/api/v1/auth'

const HOUR = 60 * 60
const DAY = 24 * HOUR
const STAFF_SESSION_MS = STAFF_SESSION_HOURS * HOUR * 1000

/**
 * The key that signs session cookies and tokens. Production must set BETTER_AUTH_SECRET; elsewhere
 * a missing one is replaced by a random key, which signs everyone out on each restart.
 */
function authSecret() {
  const secret = process.env.BETTER_AUTH_SECRET
  if (secret) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('BETTER_AUTH_SECRET is not set. Add a random value of at least 32 characters.')
  }
  if (process.env.NODE_ENV !== 'test') {
    logger.warn('BETTER_AUTH_SECRET is not set, so a random one is used and restarts sign everyone out.')
  }
  return randomBytes(32).toString('hex')
}

/** A 400 in the API's usual { message, code, fields } shape. */
function validationFailed(fields) {
  const messages = Object.values(fields)
  return new APIError('BAD_REQUEST', {
    message: messages.length === 1 ? messages[0] : 'Some details need fixing.',
    code: 'VALIDATION_FAILED',
    fields,
  })
}

// Email sign-up must say which kind of account it is, give a name, confirm the person is 18 or
// older and accept the Terms of Service and Privacy Policy.
async function checkSignUp(ctx) {
  if (ctx.path !== '/sign-up/email') return
  const fields = {}
  if (!SIGN_UP_ACCOUNT_TYPES.includes(ctx.body?.accountType)) {
    fields.accountType = 'Choose whether you are looking for work or represent an NGO.'
  }
  const name = typeof ctx.body?.name === 'string' ? ctx.body.name.trim() : ''
  if (!name) fields.name = 'Enter your name.'
  else if (name.length > NAME_MAX_LENGTH) fields.name = `Keep your name to ${NAME_MAX_LENGTH} characters or fewer.`
  if (ctx.body?.ageConfirmed !== true) fields.ageConfirmed = 'Confirm that you are 18 or older.'
  if (ctx.body?.acceptedTerms !== true) {
    fields.acceptedTerms = 'Accept the Terms of Service and Privacy Policy to continue.'
  }
  if (Object.keys(fields).length > 0) throw validationFailed(fields)
}

/**
 * Refuses a sign-in for an address with too many wrong passwords lately (docs/MVP_SPEC.md, 6.1),
 * before the password is checked. Addresses without an account lock the same way, so the
 * answer never shows who is registered.
 */
async function checkSignInLock(ctx) {
  if (ctx.path !== '/sign-in/email') return
  const minutes = await lockedMinutes(ctx.body?.email)
  if (minutes === 0) return
  throw new APIError('TOO_MANY_REQUESTS', {
    message: `Too many wrong passwords for this email address. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}, or choose a new password.`,
    code: 'SIGN_IN_LOCKED',
    minutes,
  })
}

/** After an email sign-in: a wrong password counts towards the lock; one that works clears it. */
async function countSignIn(ctx) {
  if (ctx.path !== '/sign-in/email') return
  const returned = ctx.context.returned
  if (returned instanceof Error) {
    if (returned.body?.code === 'INVALID_EMAIL_OR_PASSWORD') await recordFailure(ctx.body?.email)
    return
  }
  if (returned) await clearFailures(ctx.body?.email)
}

/**
 * Emails the person whenever their password changes (docs/MVP_SPEC.md, 9). The change stands
 * even when the email cannot be sent; sendEmail has logged and reported that already.
 */
async function tellPasswordChanged(user, appUrl) {
  try {
    await sendEmail(emails.passwordChanged({ user, appUrl }))
  } catch {
    // Reported by sendEmail.
  }
}

/** After a password change in settings that went through, the email above. */
async function noticeAfterPasswordChange(ctx, appUrl) {
  if (ctx.path !== '/change-password') return
  const returned = ctx.context.returned
  if (!returned?.user || returned instanceof Error) return
  await tellPasswordChanged(returned.user, appUrl)
}

/** A new password: the email above, and any lock on the address is lifted. */
async function afterPasswordReset(user, appUrl) {
  await clearFailures(user.email)
  await tellPasswordChanged(user, appUrl)
}

/** When a staff session must end: STAFF_SESSION_HOURS after it began. */
function staffSessionEnd(createdAt) {
  return new Date(new Date(createdAt).getTime() + STAFF_SESSION_MS)
}

/** The earlier of two dates. */
function earlier(a, b) {
  return new Date(Math.min(new Date(a).getTime(), new Date(b).getTime()))
}

/** Better Auth's log lines go to the API's own logger. */
const authLogger = {
  log(level, message, ...args) {
    const write = logger[level] ?? logger.info
    write.call(logger, args.length > 0 ? { details: args } : {}, `auth: ${message}`)
  },
}

/**
 * Builds the sign-in service on an open MongoDB connection. Its endpoints live under
 * /api/v1/auth (see app.js) and its data in the users, sessions, accounts, verifications and
 * twoFactors collections. Pass the client as well to run multi-step changes in transactions.
 * checkBreachedPasswords: refuse passwords found in data breaches (on everywhere but tests, which
 * would otherwise call the breach service for every sign-up).
 */
export function createAuth({ db, client, checkBreachedPasswords = process.env.NODE_ENV !== 'test' }) {
  const appUrl = siteUrl()
  // The address people open, so links in emails and Google's redirect go through the app.
  const baseURL = process.env.BETTER_AUTH_URL || appUrl

  const google =
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
      : {}

  return betterAuth({
    appName: 'HireNGO',
    baseURL,
    basePath: AUTH_BASE_PATH,
    secret: authSecret(),
    trustedOrigins: [appUrl],
    database: mongodbAdapter(db, { client, usePlural: true }),
    logger: authLogger,
    telemetry: { enabled: false },

    user: {
      additionalFields: {
        // Chosen at email sign-up. An account made with Google has none until the person
        // chooses it, with the 18+ and terms consents, through POST /api/v1/me/account-type.
        accountType: {
          type: 'string',
          required: false,
          input: true,
          validator: { input: z.enum(SIGN_UP_ACCOUNT_TYPES) },
        },
        // Set by the server only. Sending any of these from a client is refused.
        staffRole: { type: STAFF_ROLES, required: false, input: false },
        status: { type: USER_STATUSES, required: false, defaultValue: 'active', input: false },
        ageConfirmedAt: { type: 'date', required: false, input: false },
      },
    },

    emailAndPassword: {
      enabled: true,
      // People confirm their email before they can sign in. This is also what lets a sign-up
      // with a registered email look exactly like a new one (spec T-03).
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      resetPasswordTokenExpiresIn: HOUR,
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: ({ user }) => afterPasswordReset(user, appUrl),
      sendResetPassword: ({ user, url }) => sendEmail(emails.resetPassword({ user, url, appUrl })),
      onExistingUserSignUp: ({ user }) => sendEmail(emails.existingAccount({ user, appUrl })),
    },

    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: DAY,
      sendVerificationEmail: ({ user, url }) => sendEmail(emails.verifyEmail({ user, url, appUrl })),
    },

    socialProviders: google,
    account: { accountLinking: { enabled: true, trustedProviders: ['google'] } },

    // Staff sessions are cut to STAFF_SESSION_HOURS by the session hooks below.
    session: { expiresIn: SESSION_DAYS * DAY, updateAge: DAY },

    rateLimit: {
      enabled: process.env.NODE_ENV !== 'test',
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 15 * 60, max: 20 },
        '/sign-up/email': { window: HOUR, max: 5 },
        '/request-password-reset': { window: HOUR, max: 5 },
        // Each try checks the current password, so guessing it is slowed like signing in.
        '/change-password': { window: 15 * 60, max: 10 },
        '/send-verification-email': { window: 60, max: 1 },
        '/two-factor/*': { window: 15 * 60, max: 10 },
      },
    },

    advanced: {
      cookiePrefix: 'hirengo',
      // Secure cookies whenever the site is on HTTPS (the hosted demo); plain HTTP only on localhost.
      useSecureCookies: baseURL.startsWith('https://'),
      // The visitor's address, as Express works it out (see forwardClientIp.js). Without it, a proxy's
      // X-Forwarded-For chain leaves the rate limits one bucket shared by everyone.
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
      // Better Auth skips its origin and redirect checks when NODE_ENV is test. Keeping them on
      // everywhere means the tests check the same protection production has.
      disableOriginCheck: false,
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        await checkSignUp(ctx)
        await checkSignInLock(ctx)
      }),
      after: createAuthMiddleware(async (ctx) => {
        await countSignIn(ctx)
        await noticeAfterPasswordChange(ctx, appUrl)
      }),
    },

    databaseHooks: {
      session: {
        create: {
          // A staff member's session ends STAFF_SESSION_HOURS after sign-in, not SESSION_DAYS.
          async before(session) {
            if (!ObjectId.isValid(String(session.userId))) return { data: session }
            const user = await db
              .collection('users')
              .findOne({ _id: new ObjectId(String(session.userId)) }, { projection: { accountType: 1 } })
            if (user?.accountType !== 'staff') return { data: session }
            const start = session.createdAt ?? new Date()
            return { data: { ...session, expiresAt: earlier(session.expiresAt, staffSessionEnd(start)) } }
          },
        },
        update: {
          // Using a session renews it for SESSION_DAYS; a staff session keeps its end instead.
          async before(data, ctx) {
            const current = ctx?.context?.session
            if (!data.expiresAt || current?.user?.accountType !== 'staff') return { data }
            return { data: { ...data, expiresAt: earlier(data.expiresAt, staffSessionEnd(current.session.createdAt)) } }
          },
        },
      },
      user: {
        create: {
          async before(user, ctx) {
            if (ctx?.path !== '/sign-up/email') return { data: user }
            return { data: { ...user, name: user.name.trim(), ageConfirmedAt: new Date() } }
          },
          // The Terms and Privacy versions accepted at sign-up. Better Auth would store a list as
          // text, so it is written straight to MongoDB, once the new account has been saved.
          async after(user, ctx) {
            if (ctx?.path !== '/sign-up/email') return
            try {
              await db.collection('users').updateOne({ email: user.email }, { $set: { consents: currentConsents() } })
            } catch (error) {
              logger.error({ err: error }, 'Could not store the consents of a new account')
              reportError(error)
            }
          },
        },
        update: {
          // The account type cannot change through Better Auth's own endpoints (update-user).
          // Google sign-ups set it once through POST /api/v1/me/account-type, which also stores
          // the 18+ confirmation and the consents.
          async before(data, ctx) {
            if (!('accountType' in data) || !ctx?.path) return { data }
            throw new APIError('BAD_REQUEST', {
              message: 'The account type cannot be changed here.',
              code: 'FORBIDDEN',
            })
          },
        },
      },
    },

    plugins: [
      twoFactor({ issuer: 'HireNGO' }),
      // Sends only the first five characters of the password's SHA-1 hash to Have I Been Pwned.
      haveIBeenPwned({
        enabled: checkBreachedPasswords,
        customPasswordCompromisedMessage:
          'This password has appeared in a data breach, so it is easy to guess. Choose a different one.',
      }),
    ],
  })
}
