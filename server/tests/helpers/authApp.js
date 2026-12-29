import mongoose from 'mongoose'
import request from 'supertest'
import { createApp } from '../../src/app.js'
import { createAuth } from '../../src/auth/auth.js'
import { getOutbox } from '../../src/services/mailer.js'

export const APP_ORIGIN = 'http://localhost:5173'
export const AUTH = '/api/v1/auth'

/**
 * The app with sign-in, on the test database. Call it after useTestDatabase() has connected.
 * options go to createAuth (checkBreachedPasswords, say), appOptions to createApp (contactLimit, say).
 */
export function createAuthApp(options = {}, appOptions = {}) {
  const auth = createAuth({ db: mongoose.connection.db, client: mongoose.connection.getClient(), ...options })
  return createApp({ auth, ...appOptions })
}

/**
 * A browser-like client: it keeps cookies and sends the app's Origin, as the real app does.
 * post(), put(), patch(), delete() and get() return supertest requests. upload() sends a file as
 * the raw body, with its name in X-File-Name, as the app does.
 */
export function browser(app) {
  const agent = request.agent(app)
  return {
    agent,
    post: (path, body) => agent.post(path).set('Origin', APP_ORIGIN).send(body),
    get: (path) => agent.get(path).set('Origin', APP_ORIGIN),
    put: (path, body) => agent.put(path).set('Origin', APP_ORIGIN).send(body),
    patch: (path, body) => agent.patch(path).set('Origin', APP_ORIGIN).send(body),
    delete: (path) => agent.delete(path).set('Origin', APP_ORIGIN),
    upload: (path, bytes, { name = 'file', type = 'application/octet-stream', method = 'post' } = {}) =>
      agent[method](path).set('Origin', APP_ORIGIN).set('Content-Type', type).set('X-File-Name', encodeURIComponent(name)).send(bytes),
  }
}

/** The last email sent to an address. */
export function lastEmailTo(address) {
  const email = getOutbox().findLast((item) => item.to === address)
  if (!email) throw new Error(`No email was sent to ${address}`)
  return email
}

/** The first link in an email, as a path on the API (the host is the app's). */
export function linkIn(email) {
  const match = email.text.match(/https?:\/\/\S+/)
  if (!match) throw new Error(`No link in "${email.subject}"`)
  const url = new URL(match[0])
  return url.pathname + url.search
}

/** The Set-Cookie line for a cookie name, or undefined. */
export function setCookie(res, name) {
  return (res.headers['set-cookie'] ?? []).find((cookie) => cookie.startsWith(`${name}=`))
}

/** True when the response gives the browser a cookie with a value (not one that clears it). */
export function setsCookie(res, name) {
  const cookie = setCookie(res, name)
  return Boolean(cookie) && !cookie.startsWith(`${name}=;`) && !/Max-Age=0/i.test(cookie)
}

let accounts = 0

/**
 * Signs up an account of the given type, confirms its email and returns { client, user }: the
 * client is signed in, and user is the account's record in the users collection. The email is
 * made up unless one is given.
 */
export async function confirmedAccount(app, { accountType = 'talent', name = 'Asha Rao', email: address } = {}) {
  accounts += 1
  const email = address ?? `account-${accounts}-${Date.now()}@test.example`
  const client = browser(app)
  const res = await client.post(`${AUTH}/sign-up/email`, {
    name,
    email,
    password: 'woven threads 2027',
    accountType,
    ageConfirmed: true,
    acceptedTerms: true,
  })
  if (res.status !== 200) throw new Error(`Sign-up failed: ${res.status} ${JSON.stringify(res.body)}`)
  const confirm = await client.get(linkIn(lastEmailTo(email)))
  if (confirm.status !== 302) throw new Error(`Confirming the email failed: ${confirm.status}`)
  const user = await mongoose.connection.db.collection('users').findOne({ email })
  return { client, user }
}
