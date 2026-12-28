import { describe, expect, it } from 'vitest'
import {
  directoryReturn,
  hasNgoFilters,
  ngoApiPath,
  ngoFacts,
  ngoPath,
  ngosApiPath,
  readNgoFilters,
  toNgoSearchParams,
} from './ngoDirectory.js'

const read = (query) => readNgoFilters(new URLSearchParams(query))

describe('readNgoFilters', () => {
  it('reads the search, causes, UN goal, state and page', () => {
    expect(read('q=+pune+&category=environment&category=education&sdg=13&state=Kerala&page=3')).toEqual({
      q: 'pune',
      category: ['education', 'environment'],
      sdg: 13,
      state: 'Kerala',
      page: 3,
    })
  })

  it('drops what it does not know', () => {
    expect(read('category=space&sdg=0&state=Narnia&page=-2&sort=name')).toEqual({
      q: '',
      category: [],
      sdg: '',
      state: '',
      page: 1,
    })
    expect(read('q=' + 'a'.repeat(150)).q).toHaveLength(100)
  })
})

describe('toNgoSearchParams and ngosApiPath', () => {
  it('leaves out empty filters and the first page', () => {
    expect(toNgoSearchParams({ q: '', category: [], state: '', page: 1 }).toString()).toBe('')
    expect(toNgoSearchParams({ q: 'tree', category: ['environment'], state: 'Tamil Nadu', page: 2 }).toString()).toBe(
      'q=tree&category=environment&state=Tamil+Nadu&page=2',
    )
  })

  it('asks the API for a page of 12', () => {
    expect(ngosApiPath({ q: '', category: ['education'], state: '', page: 1 })).toBe('/ngos?category=education&limit=12')
  })

  it('round-trips through the URL', () => {
    const filters = { q: 'clinic', category: ['healthcare'], sdg: 3, state: 'Uttar Pradesh', page: 4 }
    expect(readNgoFilters(toNgoSearchParams(filters))).toEqual(filters)
  })
})

describe('hasNgoFilters', () => {
  it('is true only when something is filtered', () => {
    expect(hasNgoFilters({ q: '', category: [], state: '', page: 2 })).toBe(false)
    expect(hasNgoFilters({ q: '', category: [], state: 'Goa', page: 1 })).toBe(true)
    expect(hasNgoFilters({ q: '', category: ['education'], state: '', page: 1 })).toBe(true)
    expect(hasNgoFilters({ q: '', category: [], sdg: 5, state: '', page: 1 })).toBe(true)
  })
})

describe('paths', () => {
  it('links to a profile and its API', () => {
    expect(ngoPath('vidya-deep')).toBe('/ngos/vidya-deep')
    expect(ngoApiPath('a b')).toBe('/ngos/a%20b')
  })

  it('returns to the directory only with its own query string', () => {
    expect(directoryReturn('?state=Goa')).toBe('?state=Goa')
    expect(directoryReturn('https://evil.example/')).toBe('')
    expect(directoryReturn(undefined)).toBe('')
  })
})

describe('ngoFacts', () => {
  const words = { legalTypes: { trust: 'Trust', section8: 'Section 8 company' }, since: (year) => `Since ${year}` }

  it('says what it is, where it is based and since when', () => {
    expect(ngoFacts({ legalType: 'trust', city: 'Pune', state: 'Maharashtra', foundedYear: 2012 }, words)).toBe(
      'Trust · Pune, Maharashtra · Since 2012',
    )
  })

  it('leaves out what it does not have', () => {
    expect(ngoFacts({ legalType: 'section8', city: 'Ranchi', state: 'Jharkhand', foundedYear: null }, words)).toBe(
      'Section 8 company · Ranchi, Jharkhand',
    )
  })
})
