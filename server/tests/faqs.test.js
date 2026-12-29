// The FAQ: the starter questions, the public list and staff writing it at /admin/faqs (Week 2).
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { FAQ_AUDIENCES, FAQ_LIMITS } from '../src/constants/faqs.js'
import AuditLog from '../src/models/AuditLog.js'
import Faq from '../src/models/Faq.js'
import { faqs as starters } from '../src/seed/faqs.js'
import { loadSampleFaqs } from '../src/seed/sampleFaqs.js'
import { newFaqBody } from '../src/validation/faqs.schemas.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'

useTestDatabase()

const PUBLIC = '/api/v1/faqs'
const ADMIN = '/api/v1/admin/faqs'

const NEW_QUESTION = {
  audience: 'talent',
  question: '  Can I   apply for more than one role? ',
  answer: 'Yes, as many as you like.  \r\n\r\n\r\n\r\nEach NGO   reads its own applications.',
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

const publicList = async (query = '') => (await request(app).get(`${PUBLIC}${query}`)).body.items
const staffList = async () => (await moderator.client.get(ADMIN)).body.items
const group = (items, audience) => items.filter((item) => item.audience === audience)
const idOf = async (slug) => String((await Faq.findOne({ slug }, '_id').lean())._id)
const auditsFor = (id, action) =>
  AuditLog.find({ 'target.id': id, ...(action ? { action } : {}) })
    .sort({ at: 1, _id: 1 })
    .lean()

beforeAll(async () => {
  app = createAuthApp()
  await Promise.all([Faq.init(), AuditLog.init()])
  moderator = await staffAccount('moderator')
  support = await staffAccount('support')
})

// Each test starts from the starter questions alone.
beforeEach(async () => {
  await Faq.deleteMany({})
  await loadSampleFaqs()
})

describe('the starter questions', () => {
  it('are fifteen, five for each group, each with its own address', async () => {
    expect(starters).toHaveLength(15)
    for (const audience of FAQ_AUDIENCES) expect(group(starters, audience)).toHaveLength(5)
    const slugs = await Faq.distinct('slug')
    expect(slugs).toHaveLength(15)
  })

  it('are written as staff would have to write them', () => {
    for (const faq of starters) expect(newFaqBody.parse(faq)).toEqual(faq)
  })

  it('are added only while there are no questions, so staff changes survive seeding again', async () => {
    await Faq.updateOne({ slug: 'what-is-hirengo' }, { $set: { question: 'What is HireNGO, in short?' } })
    expect(await loadSampleFaqs()).toEqual({ added: 0, kept: 15 })
    expect(await Faq.countDocuments()).toBe(15)
    expect((await Faq.findOne({ slug: 'what-is-hirengo' })).question).toBe('What is HireNGO, in short?')

    await Faq.deleteMany({})
    expect(await loadSampleFaqs()).toEqual({ added: 15, kept: 0 })
  })
})

describe('GET /api/v1/faqs', () => {
  it('lists the questions by group, in order, with only what the page needs', async () => {
    const res = await request(app).get(PUBLIC)
    expect(res.status).toBe(200)
    const { items } = res.body
    expect(items).toHaveLength(15)
    expect(items.map((item) => item.audience)).toEqual(FAQ_AUDIENCES.flatMap((audience) => Array(5).fill(audience)))
    expect(items.map((item) => item.question)).toEqual(starters.map((faq) => faq.question))
    expect(Object.keys(items[0]).sort()).toEqual(['answer', 'audience', 'question', 'slug'])
    expect(items[0]).toMatchObject({ slug: 'what-is-hirengo', audience: 'everyone', question: 'What is HireNGO?' })
  })

  it('keeps one group with ?audience=, and treats a blank one as none', async () => {
    const ngo = await publicList('?audience=ngo')
    expect(ngo).toHaveLength(5)
    expect(ngo.every((item) => item.audience === 'ngo')).toBe(true)
    expect(ngo[0].question).toBe('Who can post roles on HireNGO?')
    expect(await publicList('?audience=')).toHaveLength(15)
  })

  it('refuses an unknown group or parameter', async () => {
    const wrong = await request(app).get(`${PUBLIC}?audience=staff`)
    expect(wrong.status).toBe(400)
    expect(wrong.body.fields.audience).toBe('Choose who the question is for: everyone, talent, ngo.')
    const extra = await request(app).get(`${PUBLIC}?page=2`)
    expect(extra.status).toBe(400)
    expect(extra.body.fields.page).toBe('Unknown field "page".')
  })

  it('leaves out hidden questions', async () => {
    await Faq.updateOne({ slug: 'what-is-hirengo' }, { $set: { visible: false } })
    const items = await publicList()
    expect(items).toHaveLength(14)
    expect(items.map((item) => item.slug)).not.toContain('what-is-hirengo')
  })
})

describe('who may use /api/v1/admin/faqs', () => {
  it('asks a visitor to sign in, and answers 404 to anyone who is not staff', async () => {
    expect((await request(app).get(ADMIN)).status).toBe(401)
    for (const accountType of ['talent', 'ngo']) {
      const { client } = await confirmedAccount(app, { accountType })
      expect((await client.get(ADMIN)).status).toBe(404)
      expect((await client.post(ADMIN, NEW_QUESTION)).status).toBe(404)
    }
  })

  it('lets support staff keep the answers up to date too', async () => {
    expect((await support.client.get(ADMIN)).status).toBe(200)
    const res = await support.client.post(ADMIN, NEW_QUESTION)
    expect(res.status).toBe(201)
    const [audit] = await auditsFor(res.body.faq.id, 'faq.create')
    expect(audit.actorRole).toBe('support')
  })
})

describe('staff listing questions', () => {
  it('shows every question in order, hidden ones too, and is never cached', async () => {
    await Faq.updateOne({ slug: 'what-is-hirengo' }, { $set: { visible: false } })
    const res = await moderator.client.get(ADMIN)
    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body.items).toHaveLength(15)
    expect(res.body.items[0]).toMatchObject({ slug: 'what-is-hirengo', visible: false })
    expect(res.body.items[1]).toMatchObject({ slug: 'does-hirengo-cost-anything', visible: true })
    expect(Object.keys(res.body.items[0]).sort()).toEqual(['answer', 'audience', 'id', 'question', 'slug', 'updatedAt', 'visible'])
  })
})

describe('staff adding a question', () => {
  it('tidies it, adds it at the end of its group and audits it', async () => {
    const res = await moderator.client.post(ADMIN, NEW_QUESTION)
    expect(res.status).toBe(201)
    expect(res.body.faq).toMatchObject({
      audience: 'talent',
      question: 'Can I apply for more than one role?',
      answer: 'Yes, as many as you like.\n\nEach NGO reads its own applications.',
      slug: 'can-i-apply-for-more-than-one-role',
      visible: true,
    })
    expect(group(res.body.items, 'talent').at(-1).id).toBe(res.body.faq.id)
    expect(group(await publicList(), 'talent').at(-1).slug).toBe('can-i-apply-for-more-than-one-role')

    const [audit] = await auditsFor(res.body.faq.id, 'faq.create')
    expect(audit).toMatchObject({ actorRole: 'moderator', data: { audience: 'talent', question: 'Can I apply for more than one role?' } })
  })

  it('gives a question with the same words the next free address', async () => {
    const res = await moderator.client.post(ADMIN, { ...NEW_QUESTION, question: 'What is HireNGO?' })
    expect(res.status).toBe(201)
    expect(res.body.faq.slug).toBe('what-is-hirengo-2')
  })

  it('says what to fix', async () => {
    const empty = await moderator.client.post(ADMIN, {})
    expect(empty.status).toBe(400)
    expect(empty.body.fields).toEqual({
      audience: 'Choose who the question is for: everyone, talent, ngo.',
      question: 'Write the question.',
      answer: 'Write the answer.',
    })

    const cases = [
      [{ question: '   ' }, 'question', 'Write the question.'],
      [{ question: 'Why?' }, 'question', `Write the question in at least ${FAQ_LIMITS.questionMin} characters.`],
      [{ question: 'q'.repeat(161) }, 'question', `Keep the question to ${FAQ_LIMITS.questionMax} characters or fewer.`],
      [{ question: 42 }, 'question', 'The question must be text.'],
      [{ answer: 'Yes.' }, 'answer', `Write the answer in at least ${FAQ_LIMITS.answerMin} characters.`],
      [{ answer: 'a'.repeat(2001) }, 'answer', 'Keep the answer to 2,000 characters or fewer.'],
      [{ audience: 'staff' }, 'audience', 'Choose who the question is for: everyone, talent, ngo.'],
      [{ slug: 'mine' }, 'slug', 'Unknown field "slug".'],
    ]
    for (const [change, field, message] of cases) {
      const res = await moderator.client.post(ADMIN, { ...NEW_QUESTION, ...change })
      expect(res.status, field).toBe(400)
      expect(res.body.fields[field]).toBe(message)
    }
    expect(await Faq.countDocuments()).toBe(15)
  })

  it('refuses a group that already holds the most questions, counting hidden ones', async () => {
    const extra = Array.from({ length: FAQ_LIMITS.perAudience - 5 }, (_, n) => ({
      audience: 'talent',
      question: `Extra question number ${n + 1}?`,
      answer: 'An answer that is long enough.',
      slug: `extra-${n + 1}`,
      position: 5 + n,
      visible: n % 2 === 0,
    }))
    await Faq.insertMany(extra)
    const res = await moderator.client.post(ADMIN, NEW_QUESTION)
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('FAQ_GROUP_FULL')
    expect(res.body.message).toBe(`A group holds at most ${FAQ_LIMITS.perAudience} questions, counting hidden ones.`)
    expect((await moderator.client.post(ADMIN, { ...NEW_QUESTION, audience: 'ngo' })).status).toBe(201)
  })
})

describe('staff changing a question', () => {
  it('edits the words, keeps the address and audits before and after', async () => {
    const id = await idOf('what-is-hirengo')
    const res = await moderator.client.patch(`${ADMIN}/${id}`, { question: 'What is HireNGO, in short?' })
    expect(res.status).toBe(200)
    expect(res.body.faq).toMatchObject({ id, slug: 'what-is-hirengo', question: 'What is HireNGO, in short?' })
    expect(res.body.items[0].question).toBe('What is HireNGO, in short?')

    const [audit] = await auditsFor(id, 'faq.edit')
    expect(audit.data).toEqual({
      question: 'What is HireNGO, in short?',
      before: { question: 'What is HireNGO?' },
      after: { question: 'What is HireNGO, in short?' },
    })
  })

  it('hides a question from the page and shows it again', async () => {
    const id = await idOf('what-is-hirengo')
    const hidden = await moderator.client.patch(`${ADMIN}/${id}`, { visible: false })
    expect(hidden.status).toBe(200)
    expect(hidden.body.faq.visible).toBe(false)
    expect((await publicList()).map((item) => item.slug)).not.toContain('what-is-hirengo')
    expect((await staffList())[0]).toMatchObject({ id, visible: false })

    await moderator.client.patch(`${ADMIN}/${id}`, { visible: true })
    expect((await publicList())[0].slug).toBe('what-is-hirengo')

    const actions = (await auditsFor(id)).map((entry) => entry.action)
    expect(actions).toEqual(['faq.hide', 'faq.show'])
    const [hide] = await auditsFor(id, 'faq.hide')
    expect(hide.data).toMatchObject({ before: { visible: true }, after: { visible: false } })
  })

  it('moves a question to the end of another group', async () => {
    const id = await idOf('what-is-hirengo')
    const res = await moderator.client.patch(`${ADMIN}/${id}`, { audience: 'ngo' })
    expect(res.status).toBe(200)
    expect(group(res.body.items, 'everyone')).toHaveLength(4)
    expect(group(res.body.items, 'ngo').at(-1).id).toBe(id)
    const [audit] = await auditsFor(id, 'faq.edit')
    expect(audit.data).toMatchObject({ before: { audience: 'everyone' }, after: { audience: 'ngo' } })
  })

  it('saves and audits nothing when nothing changes', async () => {
    const id = await idOf('what-is-hirengo')
    const before = await Faq.findById(id).lean()
    const res = await moderator.client.patch(`${ADMIN}/${id}`, { question: '  What is   HireNGO? ', visible: true })
    expect(res.status).toBe(200)
    expect(await auditsFor(id)).toHaveLength(0)
    expect((await Faq.findById(id).lean()).updatedAt).toEqual(before.updatedAt)
  })

  it('says what to fix, and answers 404 for a question that is not there', async () => {
    const id = await idOf('what-is-hirengo')
    const empty = await moderator.client.patch(`${ADMIN}/${id}`, {})
    expect(empty.status).toBe(400)
    expect(empty.body.message).toBe('Send at least one change: audience, question, answer or visible.')
    const yes = await moderator.client.patch(`${ADMIN}/${id}`, { visible: 'yes' })
    expect(yes.body.fields.visible).toBe('visible must be true or false.')
    expect((await moderator.client.patch(`${ADMIN}/not-an-id`, { visible: false })).status).toBe(404)
    expect((await moderator.client.patch(`${ADMIN}/${new mongoose.Types.ObjectId()}`, { visible: false })).status).toBe(404)
  })
})

describe('staff reordering questions', () => {
  const move = (id, direction) => moderator.client.post(`${ADMIN}/${id}/move`, { direction })
  const talentSlugs = async () => group(await staffList(), 'talent').map((item) => item.slug)

  it('swaps a question with its neighbour and audits it', async () => {
    const [first, second] = await talentSlugs()
    const id = await idOf(second)
    const res = await move(id, 'up')
    expect(res.status).toBe(200)
    expect(group(res.body.items, 'talent').slice(0, 2).map((item) => item.slug)).toEqual([second, first])
    expect(group(await publicList(), 'talent')[0].slug).toBe(second)

    const [audit] = await auditsFor(id, 'faq.move')
    expect(audit.data).toMatchObject({ audience: 'talent', direction: 'up', from: 2, to: 1 })
  })

  it('leaves the first question going up and the last going down where they are', async () => {
    const before = await talentSlugs()
    const first = await idOf(before[0])
    const last = await idOf(before.at(-1))
    expect((await move(first, 'up')).status).toBe(200)
    expect((await move(last, 'down')).status).toBe(200)
    expect(await talentSlugs()).toEqual(before)
    expect(await auditsFor(first)).toHaveLength(0)
    expect(await auditsFor(last)).toHaveLength(0)
  })

  it('counts hidden questions, which staff still see in the list', async () => {
    const before = await talentSlugs()
    await Faq.updateOne({ slug: before[1] }, { $set: { visible: false } })
    await move(await idOf(before[2]), 'up')
    expect(await talentSlugs()).toEqual([before[0], before[2], before[1], ...before.slice(3)])
  })

  it('numbers the group afresh, so questions sharing a position settle, without marking them edited', async () => {
    await Faq.updateMany({ audience: 'talent' }, { $set: { position: 0 } })
    const before = await talentSlugs()
    const stamps = await Faq.find({ audience: 'talent' }, 'updatedAt').lean()
    await move(await idOf(before[4]), 'up')
    expect(await talentSlugs()).toEqual([before[0], before[1], before[2], before[4], before[3]])
    const positions = (await Faq.find({ audience: 'talent' }, 'position').sort({ position: 1 }).lean()).map((item) => item.position)
    expect(positions).toEqual([0, 1, 2, 3, 4])
    const after = await Faq.find({ audience: 'talent' }, 'updatedAt').lean()
    expect(after.map((item) => item.updatedAt)).toEqual(stamps.map((item) => item.updatedAt))
  })

  it('says what to fix, and answers 404 for a question that is not there', async () => {
    const id = await idOf('what-is-hirengo')
    const wrong = await moderator.client.post(`${ADMIN}/${id}/move`, { direction: 'left' })
    expect(wrong.status).toBe(400)
    expect(wrong.body.fields.direction).toBe('Move the question up or down.')
    expect((await move('not-an-id', 'up')).status).toBe(404)
    expect((await move(new mongoose.Types.ObjectId(), 'up')).status).toBe(404)
  })
})
