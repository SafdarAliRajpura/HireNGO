// Contact Us: the public form at POST /contact, its emails and limits, and the staff inbox at
// /admin/contact (Week 2).
import mongoose from 'mongoose'
import request from 'supertest'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { CONTACT_KEPT_FOR_SECONDS, CONTACT_PER_HOUR } from '../src/constants/contact.js'
import AuditLog from '../src/models/AuditLog.js'
import ContactMessage from '../src/models/ContactMessage.js'
import { getOutbox } from '../src/services/mailer.js'
import { browser, confirmedAccount, createAuthApp, lastEmailTo } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const CONTACT = '/api/v1/contact'
const ADMIN = '/api/v1/admin/contact'
const TEAM = 'team@hirengo.example'

const MESSAGE = {
  name: '  Asha   Rao ',
  email: ' Asha.Rao@Example.ORG ',
  topic: 'roles',
  message: 'I applied for the coordinator role.  \r\n\r\n\r\n\r\nHow do I know   the NGO has read it?',
}

let app
let moderator
let support

/** A signed-in staff account in the given role: { client, user }. */
async function staffAccount(staffRole) {
  const account = await confirmedAccount(app, { accountType: 'talent', name: 'Kabir Shah' })
  await mongoose.connection.db.collection('users').updateOne({ _id: account.user._id }, { $set: { accountType: 'staff', staffRole } })
  return account
}

const send = (body, to = app) => browser(to).post(CONTACT, body)
const emailsTo = (address) => getOutbox().filter((email) => email.to === address)

/** Messages saved straight to the database, the first oldest, a minute apart. */
async function saveMessages(count, { status = 'new' } = {}) {
  const start = Date.now() - count * 60_000
  const docs = Array.from({ length: count }, (_, index) => {
    const at = new Date(start + index * 60_000)
    return {
      name: `Sender ${index + 1}`,
      email: `sender-${index + 1}@example.org`,
      topic: 'general',
      message: `Message number ${index + 1}, long enough to send.`,
      reference: `REF${String(index + 1).padStart(3, '0')}`,
      status,
      handledAt: status === 'handled' ? at : null,
      handledBy: null,
      createdAt: at,
      updatedAt: at,
    }
  })
  await ContactMessage.collection.insertMany(docs)
  return docs
}

beforeAll(async () => {
  // A high limit here; the limit itself is tested on an app of its own.
  app = createAuthApp({}, { contactLimit: { limit: 1000 } })
  await Promise.all([ContactMessage.init(), AuditLog.init()])
  moderator = await staffAccount('moderator')
  support = await staffAccount('support')
})

beforeEach(async () => {
  await ContactMessage.deleteMany({})
})

afterEach(() => {
  delete process.env.CONTACT_INBOX
})

describe('sending a message', () => {
  it('saves it tidied, as new, and answers with a reference to quote', async () => {
    const res = await send(MESSAGE)
    expect(res.status).toBe(201)
    expect(res.body.received).toBe(true)
    expect(res.body.reference).toMatch(/^[0-9A-F]{6}$/)

    const saved = await ContactMessage.findOne({}).lean()
    expect(saved).toMatchObject({
      name: 'Asha Rao',
      email: 'asha.rao@example.org',
      topic: 'roles',
      message: 'I applied for the coordinator role.\n\nHow do I know the NGO has read it?',
      status: 'new',
      handledAt: null,
      handledBy: null,
      reference: res.body.reference,
    })
    expect(String(saved._id).toUpperCase().endsWith(res.body.reference)).toBe(true)
  })

  it('emails the sender a confirmation that repeats none of their words', async () => {
    const { body } = await send(MESSAGE)
    const email = lastEmailTo('asha.rao@example.org')
    expect(email.subject).toBe('We got your message')
    expect(email.text).toContain(body.reference)
    expect(email.text).toContain('finding or applying for a role')
    expect(email.text).toContain('/faq')
    expect(email.replyTo).toBeUndefined()
    for (const words of ['Asha', 'coordinator', 'read it']) {
      expect(email.text).not.toContain(words)
      expect(email.html).not.toContain(words)
    }
  })

  it('copies the team inbox, with replies going to the sender, when CONTACT_INBOX is set', async () => {
    process.env.CONTACT_INBOX = ` ${TEAM} `
    const { body } = await send(MESSAGE)
    const copy = lastEmailTo(TEAM)
    expect(copy.replyTo).toBe('asha.rao@example.org')
    expect(copy.subject).toBe(`New message from Asha Rao: Finding or applying for a role (${body.reference})`)
    expect(copy.text).toContain('Asha Rao (asha.rao@example.org) wrote about finding or applying for a role:')
    expect(copy.text).toContain('I applied for the coordinator role.')
    expect(copy.text).toContain('How do I know the NGO has read it?')
    expect(copy.text).toContain('/admin/contact')
  })

  it('sends the team no copy while CONTACT_INBOX is not set', async () => {
    const before = emailsTo(TEAM).length
    expect((await send(MESSAGE)).status).toBe(201)
    expect(emailsTo(TEAM)).toHaveLength(before)
  })

  it('says what to fix in each field', async () => {
    const empty = await send({})
    expect(empty.status).toBe(400)
    expect(empty.body.fields).toEqual({
      name: 'Write your name.',
      email: 'Enter an email address such as name@example.org, so we can reply.',
      topic: 'Choose what your message is about.',
      message: 'Write your message.',
    })

    const cases = [
      [{ name: 'A' }, 'name', 'Write your name in at least 2 characters.'],
      [{ name: 'A'.repeat(81) }, 'name', 'Keep your name to 80 characters or fewer.'],
      [{ email: 'asha@' }, 'email', 'Enter an email address such as name@example.org, so we can reply.'],
      [{ topic: 'billing' }, 'topic', 'Choose what your message is about.'],
      [{ message: 'Too short.' }, 'message', 'Tell us a little more: at least 20 characters.'],
      [{ message: 'x'.repeat(3001) }, 'message', 'Keep the message to 3,000 characters or fewer.'],
      [{ status: 'handled' }, 'status', 'Unknown field "status".'],
    ]
    for (const [change, field, problem] of cases) {
      const res = await send({ ...MESSAGE, ...change })
      expect(res.status).toBe(400)
      expect(res.body.fields[field]).toBe(problem)
    }
    expect(await ContactMessage.countDocuments()).toBe(0)
  })

  it('drops a message whose hidden field is filled in, with the same answer as a real one', async () => {
    const sent = getOutbox().length
    const res = await send({ ...MESSAGE, website: 'https://spam.example' })
    expect(res.status).toBe(201)
    expect(res.body).toEqual({ received: true, reference: expect.stringMatching(/^[0-9A-F]{6}$/) })
    expect(await ContactMessage.countDocuments()).toBe(0)
    expect(getOutbox()).toHaveLength(sent)
  })

  it(`takes ${CONTACT_PER_HOUR} messages an hour from one address, not counting refused ones`, async () => {
    const limited = createAuthApp()
    for (let n = 0; n < 3; n += 1) expect((await send({ ...MESSAGE, topic: 'nope' }, limited)).status).toBe(400)
    for (let n = 0; n < CONTACT_PER_HOUR; n += 1) expect((await send(MESSAGE, limited)).status).toBe(201)

    const over = await send(MESSAGE, limited)
    expect(over.status).toBe(429)
    expect(over.body.code).toBe('RATE_LIMITED')
    expect(over.body.message).toBe('You have already sent several messages in the last hour. Please try again later.')
    expect(over.headers['retry-after']).toBeDefined()
    expect(await ContactMessage.countDocuments()).toBe(CONTACT_PER_HOUR)
  })

  it('is deleted by MongoDB 12 months after it arrives', async () => {
    const indexes = await ContactMessage.collection.indexes()
    const ttl = indexes.find((index) => index.key.createdAt === 1 && Object.keys(index.key).length === 1)
    expect(ttl.expireAfterSeconds).toBe(CONTACT_KEPT_FOR_SECONDS)
    expect(CONTACT_KEPT_FOR_SECONDS).toBe(365 * 24 * 60 * 60)
  })
})

describe('who may use /api/v1/admin/contact', () => {
  it('asks a visitor to sign in, answers 404 to anyone who is not staff, and lets support staff in', async () => {
    expect((await request(app).get(ADMIN)).status).toBe(401)
    for (const accountType of ['talent', 'ngo']) {
      const { client } = await confirmedAccount(app, { accountType })
      expect((await client.get(ADMIN)).status).toBe(404)
    }
    const [message] = await saveMessages(1)
    const { _id } = await ContactMessage.findOne({ reference: message.reference }, '_id').lean()
    expect((await support.client.get(ADMIN)).status).toBe(200)
    expect((await support.client.patch(`${ADMIN}/${_id}`, { status: 'handled' })).status).toBe(200)
  })
})

describe('the staff inbox', () => {
  it('lists new messages oldest first, 20 a page, with the size of each queue', async () => {
    await saveMessages(22)
    await saveMessages(3, { status: 'handled' })

    const first = await moderator.client.get(ADMIN)
    expect(first.status).toBe(200)
    expect(first.headers['cache-control']).toBe('no-store')
    expect(first.body).toMatchObject({ total: 22, page: 1, pages: 2, limit: 20, counts: { new: 22, handled: 3 } })
    expect(first.body.items).toHaveLength(20)
    expect(first.body.items[0]).toMatchObject({
      name: 'Sender 1',
      email: 'sender-1@example.org',
      topic: 'general',
      reference: 'REF001',
      status: 'new',
      handledAt: null,
      handledBy: null,
    })
    expect(Object.keys(first.body.items[0]).sort()).toEqual(
      ['createdAt', 'email', 'handledAt', 'handledBy', 'id', 'message', 'name', 'reference', 'status', 'topic'].sort(),
    )

    const second = await moderator.client.get(`${ADMIN}?page=2`)
    expect(second.body.items.map((item) => item.name)).toEqual(['Sender 21', 'Sender 22'])
  })

  it('lists handled messages latest first', async () => {
    await saveMessages(3, { status: 'handled' })
    const res = await moderator.client.get(`${ADMIN}?status=handled`)
    expect(res.body.items.map((item) => item.reference)).toEqual(['REF003', 'REF002', 'REF001'])
  })

  it('marks a message handled, and back to new, each with an audit entry', async () => {
    await send(MESSAGE)
    const { _id, reference } = await ContactMessage.findOne({}).lean()

    const handled = await moderator.client.patch(`${ADMIN}/${_id}`, { status: 'handled' })
    expect(handled.status).toBe(200)
    expect(handled.body.message).toMatchObject({ status: 'handled', handledBy: { name: 'Kabir Shah' }, reference })
    expect(handled.body.message.handledAt).toEqual(expect.any(String))
    expect(handled.body.counts).toEqual({ new: 0, handled: 1 })
    expect((await moderator.client.get(`${ADMIN}?status=handled`)).body.items[0].id).toBe(String(_id))

    const reopened = await moderator.client.patch(`${ADMIN}/${_id}`, { status: 'new' })
    expect(reopened.body.message).toMatchObject({ status: 'new', handledAt: null, handledBy: null })
    expect(reopened.body.counts).toEqual({ new: 1, handled: 0 })

    const audits = await AuditLog.find({ 'target.id': _id }).sort({ at: 1, _id: 1 }).lean()
    expect(audits.map((entry) => entry.action)).toEqual(['contact.handle', 'contact.reopen'])
    expect(audits[0]).toMatchObject({ actorRole: 'moderator', target: { kind: 'contactMessage' }, data: { reference, topic: 'roles' } })
  })

  it('leaves a message already in that state as it is', async () => {
    await send(MESSAGE)
    const { _id } = await ContactMessage.findOne({}).lean()
    const res = await moderator.client.patch(`${ADMIN}/${_id}`, { status: 'new' })
    expect(res.status).toBe(200)
    expect(res.body.message.status).toBe('new')
    expect(await AuditLog.countDocuments({ 'target.id': _id })).toBe(0)
  })

  it('says what to fix, and answers 404 for a message that is not there', async () => {
    await send(MESSAGE)
    const { _id } = await ContactMessage.findOne({}).lean()
    const wrong = await moderator.client.patch(`${ADMIN}/${_id}`, { status: 'done' })
    expect(wrong.status).toBe(400)
    expect(wrong.body.fields.status).toBe('Mark the message handled or new.')
    expect((await moderator.client.get(`${ADMIN}?status=spam`)).body.fields.status).toBe('Unknown status. Use one of: new, handled.')
    expect((await moderator.client.patch(`${ADMIN}/not-an-id`, { status: 'handled' })).status).toBe(404)
    expect((await moderator.client.patch(`${ADMIN}/${new mongoose.Types.ObjectId()}`, { status: 'handled' })).status).toBe(404)
  })
})
