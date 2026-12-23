// Saved roles for job seekers and volunteers (docs/MVP_SPEC.md, A4, T-12, 6.2 and 8.5).
import mongoose from 'mongoose'
import request from 'supertest'
import { beforeAll, describe, expect, it } from 'vitest'
import { SAVED_ROLES_LIMIT } from '../src/constants/savedRoles.js'
import Opportunity from '../src/models/Opportunity.js'
import Organization from '../src/models/Organization.js'
import SavedOpportunity from '../src/models/SavedOpportunity.js'
import { loadSampleData } from '../src/seed/sampleData.js'
import { confirmedAccount, createAuthApp } from './helpers/authApp.js'
import { useTestDatabase } from './helpers/database.js'
import { DAY_MS, addRole } from './helpers/roles.js'

useTestDatabase()

const SAVED = '/api/v1/me/saved'
const IDS = '/api/v1/me/saved/ids'
const one = (id) => `${SAVED}/${id}`

let app
let openRoles

beforeAll(async () => {
  app = createAuthApp()
  await loadSampleData()
  await SavedOpportunity.init()
  openRoles = await Opportunity.find({ listed: true }).sort({ publishedAt: -1 }).limit(6).lean()
})

const talent = async () => (await confirmedAccount(app)).client

describe('saving roles', () => {
  it('T-12: a saved role is in the list, and saving it again keeps one copy', async () => {
    const client = await talent()
    const role = openRoles[0]

    const first = await client.put(one(role._id))
    const again = await client.put(one(role._id))

    expect(first.status).toBe(200)
    expect(first.body).toEqual({ saved: true, id: String(role._id), total: 1 })
    expect(again.body).toEqual({ saved: true, id: String(role._id), total: 1 })

    const ids = await client.get(IDS)
    expect(ids.status).toBe(200)
    expect(ids.headers['cache-control']).toBe('no-store')
    expect(ids.body).toEqual({ ids: [String(role._id)], total: 1, limit: SAVED_ROLES_LIMIT })

    const list = await client.get(SAVED)
    expect(list.status).toBe(200)
    expect(list.headers['cache-control']).toBe('no-store')
    expect(list.body.total).toBe(1)
    expect(list.body.limit).toBe(SAVED_ROLES_LIMIT)
    expect(list.body.items[0]).toMatchObject({
      _id: String(role._id),
      title: role.title,
      slug: role.slug,
      state: 'open',
      savedAt: expect.any(String),
      organization: { name: expect.any(String), slug: expect.any(String), verified: true },
    })
  })

  it('T-12: pressing Save again removes the role, and removing is safe to repeat', async () => {
    const client = await talent()
    const role = openRoles[1]
    await client.put(one(role._id))

    const removed = await client.delete(one(role._id))
    const again = await client.delete(one(role._id))

    expect(removed.status).toBe(200)
    expect(removed.body).toEqual({ saved: false, id: String(role._id), total: 0 })
    expect(again.body).toEqual({ saved: false, id: String(role._id), total: 0 })
    expect((await client.get(SAVED)).body.items).toEqual([])
  })

  it('lists the latest saved first, as cards without the long text or the apply address', async () => {
    const client = await talent()
    for (const role of openRoles.slice(0, 3)) await client.put(one(role._id))

    const { body } = await client.get(SAVED)

    expect(body.items.map((item) => item.title)).toEqual(
      openRoles
        .slice(0, 3)
        .reverse()
        .map((role) => role.title),
    )
    for (const item of body.items) {
      expect(item).not.toHaveProperty('description')
      expect(item).not.toHaveProperty('applyEmail')
      expect(item).not.toHaveProperty('listed')
      expect(item.organization).not.toHaveProperty('email')
    }
    expect((await client.get(IDS)).body.ids).toEqual(body.items.map((item) => item._id))
  })

  it('keeps each person’s list to themself', async () => {
    const asha = await talent()
    const ravi = await talent()
    await asha.put(one(openRoles[0]._id))

    await ravi.delete(one(openRoles[0]._id))

    expect((await ravi.get(SAVED)).body.items).toEqual([])
    expect((await asha.get(IDS)).body.ids).toEqual([String(openRoles[0]._id)])
  })

  it('saves only roles that are open: paused, in review, closed, expired and unknown ones get 404', async () => {
    const client = await talent()
    const roles = await Promise.all([
      addRole('vidya-deep', { title: 'Paused Buddy', status: 'paused', listed: false, pausedAt: new Date() }),
      addRole('vidya-deep', { title: 'Held Buddy', status: 'in_review', listed: false }),
      addRole('vidya-deep', { title: 'Shut Buddy', status: 'closed', listed: false, closedReason: 'filled' }),
      addRole('vidya-deep', { title: 'Late Buddy', deadline: new Date(Date.now() - DAY_MS) }),
    ])

    for (const role of roles) {
      const res = await client.put(one(role._id))
      expect(res.status, role.title).toBe(404)
      expect(res.body.code).toBe('NOT_FOUND')
    }
    expect((await client.put(one(new mongoose.Types.ObjectId()))).status).toBe(404)
    expect((await client.put(one('not-an-id'))).status).toBe(404)
    expect((await client.delete(one('not-an-id'))).status).toBe(404)
    expect((await client.get(IDS)).body.total).toBe(0)
  })

  it(`stops at ${SAVED_ROLES_LIMIT} roles with 409 SAVED_LIMIT, while a role already saved stays saved`, async () => {
    const { client, user } = await confirmedAccount(app)
    const kept = openRoles[2]
    await client.put(one(kept._id))
    await SavedOpportunity.insertMany(
      Array.from({ length: SAVED_ROLES_LIMIT - 1 }, () => ({
        user: user._id,
        opportunity: new mongoose.Types.ObjectId(),
      })),
    )

    const full = await client.put(one(openRoles[3]._id))
    const again = await client.put(one(kept._id))

    expect(full.status).toBe(409)
    expect(full.body.code).toBe('SAVED_LIMIT')
    expect(full.body.message).toContain(String(SAVED_ROLES_LIMIT))
    expect(again.status).toBe(200)
    expect(again.body.total).toBe(SAVED_ROLES_LIMIT)

    // Roles that no longer exist drop out of the list.
    const list = await client.get(SAVED)
    expect(list.body.items.map((item) => item.title)).toEqual([kept.title])
  })
})

describe('roles that change after they were saved', () => {
  it('6.2: a closed role stays in the list, marked closed, and so does one past its closing date', async () => {
    const client = await talent()
    const filled = await addRole('saaksharta-sangam', { title: 'Filled Tutor' })
    const late = await addRole('saaksharta-sangam', { title: 'Late Tutor' })
    await client.put(one(filled._id))
    await client.put(one(late._id))

    const closedAt = new Date()
    await Opportunity.updateOne(
      { _id: filled._id },
      { status: 'closed', listed: false, closedAt, closedReason: 'filled' },
    )
    await Opportunity.updateOne({ _id: late._id }, { deadline: new Date(Date.now() - DAY_MS) })

    const { body } = await client.get(SAVED)
    const byTitle = Object.fromEntries(body.items.map((item) => [item.title, item]))

    expect(byTitle['Filled Tutor']).toMatchObject({ state: 'closed', status: 'closed', slug: filled.slug })
    expect(byTitle['Filled Tutor'].closedAt).toBe(closedAt.toISOString())
    expect(byTitle['Filled Tutor']).not.toHaveProperty('closedReason')
    expect(byTitle['Late Tutor']).toMatchObject({ state: 'closed', status: 'open' })
    expect((await client.put(one(filled._id))).body).toMatchObject({ saved: true, total: 2 })
  })

  it('shows a role closed over 90 days ago by its title alone, since its page is gone', async () => {
    const client = await talent()
    const old = await addRole('saaksharta-sangam', { title: 'Old Tutor' })
    await client.put(one(old._id))
    const longAgo = new Date(Date.now() - 91 * DAY_MS)
    await Opportunity.updateOne(
      { _id: old._id },
      { status: 'closed', listed: false, closedAt: longAgo, closedReason: 'deadline', deadline: longAgo },
    )

    const { body } = await client.get(SAVED)
    expect(body.items).toHaveLength(1)
    expect(body.items[0]).toMatchObject({ title: 'Old Tutor', state: 'unavailable' })
    expect(body.items[0]).not.toHaveProperty('slug')
  })

  it('shows a paused, held, removed or suspended role by its title alone, since it has no page now', async () => {
    const client = await talent()
    const paused = await addRole('ujjwal-path', { title: 'Paused Mentor' })
    const held = await addRole('ujjwal-path', { title: 'Held Mentor' })
    const removed = await addRole('ujjwal-path', { title: 'Removed Mentor' })
    for (const role of [paused, held, removed]) await client.put(one(role._id))

    await Opportunity.updateOne({ _id: paused._id }, { status: 'paused', listed: false, pausedAt: new Date() })
    await Opportunity.updateOne({ _id: held._id }, { status: 'in_review', listed: false })
    await Opportunity.updateOne(
      { _id: removed._id },
      { status: 'closed', listed: false, closedAt: new Date(), closedReason: 'removed' },
    )

    const { body } = await client.get(SAVED)

    expect(body.items).toHaveLength(3)
    for (const item of body.items) {
      expect(item.state).toBe('unavailable')
      expect(Object.keys(item).sort()).toEqual(['_id', 'organization', 'savedAt', 'state', 'title'])
      expect(item.organization).toEqual({ name: expect.any(String) })
    }

    // An NGO suspended after the role was saved: its open roles have no page either.
    const other = await talent()
    const role = await addRole('vidya-deep', { title: 'Suspended Buddy' })
    await other.put(one(role._id))
    await Organization.updateOne({ slug: 'vidya-deep' }, { status: 'suspended' })
    try {
      const list = await other.get(SAVED)
      expect(list.body.items[0]).toMatchObject({ title: 'Suspended Buddy', state: 'unavailable' })
    } finally {
      await Organization.updateOne({ slug: 'vidya-deep' }, { status: 'active' })
    }
  })
})

describe('who may save roles', () => {
  it('is for job seekers and volunteers only: NGO accounts get 403, visitors 401', async () => {
    const { client: ngo } = await confirmedAccount(app, { accountType: 'ngo' })
    const role = openRoles[0]

    for (const res of [await ngo.get(SAVED), await ngo.get(IDS), await ngo.put(one(role._id)), await ngo.delete(one(role._id))]) {
      expect(res.status).toBe(403)
      expect(res.body.code).toBe('WRONG_ACCOUNT_TYPE')
    }
    expect((await request(app).get(SAVED)).status).toBe(401)
    expect((await request(app).get(IDS)).status).toBe(401)
  })
})
