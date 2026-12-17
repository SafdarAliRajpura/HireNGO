import { describe, expect, it } from 'vitest'
import { JOBS_PER_PAGE } from '../data/jobOptions.js'
import { hasActiveFilters, readFilters, toApiPath, toSearchParams } from './jobFilters.js'

const DEFAULTS = { q: '', category: '', type: '', mode: '', sort: 'newest', page: 1 }

describe('readFilters', () => {
  it('gives the defaults for an empty URL', () => {
    expect(readFilters(new URLSearchParams())).toEqual(DEFAULTS)
  })

  it('reads known values', () => {
    const params = new URLSearchParams('q= teacher &category=education&type=job&mode=remote&sort=closing&page=3')
    expect(readFilters(params)).toEqual({
      q: 'teacher',
      category: 'education',
      type: 'job',
      mode: 'remote',
      sort: 'closing',
      page: 3,
    })
  })

  it('drops unknown values and bad pages', () => {
    const params = new URLSearchParams('category=space&type=intern&mode=moon&sort=random&page=-2')
    expect(readFilters(params)).toEqual(DEFAULTS)
  })

  it('cuts the search to 100 characters', () => {
    const params = new URLSearchParams({ q: 'a'.repeat(150) })
    expect(readFilters(params).q).toHaveLength(100)
  })
})

describe('toSearchParams', () => {
  it('leaves out defaults so URLs stay short', () => {
    expect(toSearchParams(DEFAULTS).toString()).toBe('')
  })

  it('round-trips through readFilters', () => {
    const filters = { q: 'health', category: 'healthcare', type: 'volunteer', mode: 'hybrid', sort: 'closing', page: 2 }
    expect(readFilters(toSearchParams(filters))).toEqual(filters)
  })
})

describe('toApiPath', () => {
  it('asks for one page of results', () => {
    expect(toApiPath({ ...DEFAULTS, category: 'education' })).toBe(`/jobs?category=education&limit=${JOBS_PER_PAGE}`)
  })
})

describe('hasActiveFilters', () => {
  it('ignores the sort order and page', () => {
    expect(hasActiveFilters({ ...DEFAULTS, sort: 'closing', page: 4 })).toBe(false)
  })

  it.each(['q', 'category', 'type', 'mode'])('is true when %s is set', (key) => {
    expect(hasActiveFilters({ ...DEFAULTS, [key]: 'x' })).toBe(true)
  })
})
