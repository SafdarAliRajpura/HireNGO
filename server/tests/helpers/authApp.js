import mongoose from 'mongoose'
import request from 'supertest'
import { createApp } from '../../src/app.js'
import { createAuth } from '../../src/auth/auth.js'
import { getOutbox } from '../../src/services/mailer.js'

export const APP_ORIGIN = 'http://localhost:5173'
export const AUTH = '/api/v1/auth'

/**
 * The app with sign-in, on the test database. Call it after useTestDatabase() has connected.
 * options go to createAuth (checkBreachedPasswords, say).
 */
export function createAuthApp(options = {}) {
  const auth = createAuth({ db: mongoose.connection.db, client: mongoose.connection.getClient(), ...options })
  return createApp({ auth })
}

/**
 * A browser-like client: it keeps cookies and sends the app's Origin, as the real app does.
 * post(), put() and get() return supertest requests.
 */
export function browser(app) {
  const agent = request.agent(app)
  return {
    agent,
    post: (path, body) => agent.post(path).set('Origin', APP_ORIGIN).send(body),
    get: (path) => agent.get(path).set('Origin', APP_ORIGIN),
    put: (path, body) => agent.put(path).set('Origin', APP_ORIGIN).send(body),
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
