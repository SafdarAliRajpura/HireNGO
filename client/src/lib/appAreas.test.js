import { describe, expect, it } from 'vitest'
import { appAreas } from '../data/appAreas.js'
import { appIconMap } from '../data/appIconMap.js'
import { areaFor, firstName, homeFor, initials, itemHref } from './appAreas.js'

describe('areas', () => {
  it('sends each account type to its own home', () => {
    expect(homeFor('talent')).toBe('/app')
    expect(homeFor('ngo')).toBe('/org')
    expect(homeFor('staff')).toBe('/admin')
    expect(homeFor('visitor')).toBe('/')
    // An account made with Google chooses its type first.
    expect(homeFor(null)).toBe('/welcome')
    expect(homeFor(undefined)).toBe('/welcome')
  })

  it('builds links inside and outside an area', () => {
    const talent = areaFor('talent')
    expect(itemHref(talent, { path: '' })).toBe('/app')
    expect(itemHref(talent, { path: 'profile' })).toBe('/app/profile')
    expect(itemHref(talent, { to: '/jobs' })).toBe('/jobs')
  })

  it.each(appAreas.map((area) => [area.id, area]))('%s has a home page, unique ids and at most four tabs', (_, area) => {
    expect(area.nav.filter((item) => item.path === '')).toHaveLength(1)
    expect(new Set(area.nav.map((item) => item.id)).size).toBe(area.nav.length)
    expect(area.nav.filter((item) => item.tab).length).toBeLessThanOrEqual(4)
    for (const item of area.nav) {
      expect(Boolean(item.to) !== (item.path !== undefined)).toBe(true)
      if (item.path !== undefined) expect(item.soon?.phase).toMatch(/^Phase \d/)
      expect(appIconMap[item.icon], item.icon).toBeDefined()
    }
  })
})

describe('names', () => {
  it('greets by the first word of the name', () => {
    expect(firstName('  Asha Rao ')).toBe('Asha')
    expect(firstName('')).toBe('')
    expect(firstName(null)).toBe('')
  })

  it('makes up to two initials', () => {
    expect(initials('Asha Rao')).toBe('AR')
    expect(initials('asha')).toBe('A')
    expect(initials('Asha Devi Rao')).toBe('AR')
    expect(initials('  ')).toBe('?')
  })
})
