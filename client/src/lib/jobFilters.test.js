import { describe, expect, it } from 'vitest'
import { JOBS_PER_PAGE } from '../data/jobOptions.js'
import {
  activeFilterCount,
  citiesApiPath,
  hasActiveFilters,
  jobsQuery,
  readFilters,
  toApiPath,
  toSearchParams,
  toggleCause,
} from './jobFilters.js'

const DEFAULTS = {
  q: '',
  category: [],
  sdg: '',
  state: '',
  city: '',
  type: '',
  commitment: '',
  mode: '',
  sort: 'newest',
  page: 1,
}

describe('readFilters', () => {
  it('gives the defaults for an empty URL', () => {
    expect(readFilters(new URLSearchParams())).toEqual(DEFAULTS)
  })

  it('reads known values', () => {
    const params = new URLSearchParams(
      'q= teacher &category=education&sdg=4&state=Maharashtra&city= Pune &type=job&commitment=part-time&mode=remote&sort=closing&page=3',
    )
    expect(readFilters(params)).toEqual({
      q: 'teacher',
      category: ['education'],
      sdg: 4,
      state: 'Maharashtra',
      city: 'Pune',
      type: 'job',
      commitment: 'part-time',
      mode: 'remote',
      sort: 'closing',
      page: 3,
    })
  })

  it('drops unknown values and bad pages', () => {
    const params = new URLSearchParams(
      'category=space&sdg=18&state=Bombay&type=intern&commitment=weekends&mode=moon&sort=random&page=-2',
    )
    expect(readFilters(params)).toEqual(DEFAULTS)
  })

  it.each(['0', '18', '4.5', 'four', '04x', ''])('drops the UN goal %j', (value) => {
    expect(readFilters(new URLSearchParams({ sdg: value })).sdg).toBe('')
  })

  it('takes a state only as the API writes it', () => {
    expect(readFilters(new URLSearchParams('state=Tamil+Nadu')).state).toBe('Tamil Nadu')
    expect(readFilters(new URLSearchParams('state=tamil+nadu')).state).toBe('')
  })

  it('reads several causes, once each, in the listed order', () => {
    const params = new URLSearchParams('category=healthcare&category=space&category=education&category=healthcare')
    expect(readFilters(params).category).toEqual(['education', 'healthcare'])
  })

  it('cuts the search to 100 characters', () => {
    const params = new URLSearchParams({ q: 'a'.repeat(150) })
    expect(readFilters(params).q).toHaveLength(100)
  })

  it('cuts the city to 60 characters, the most the API takes', () => {
    const params = new URLSearchParams({ city: 'b'.repeat(80) })
    expect(readFilters(params).city).toHaveLength(60)
  })
})

describe('toSearchParams', () => {
  it('leaves out defaults so URLs stay short', () => {
    expect(toSearchParams(DEFAULTS).toString()).toBe('')
  })

  it('repeats the category param for each cause', () => {
    expect(toSearchParams({ ...DEFAULTS, category: ['education', 'healthcare'] }).toString()).toBe(
      'category=education&category=healthcare',
    )
  })

  it('round-trips through readFilters', () => {
    const filters = {
      q: 'health',
      category: ['education', 'healthcare'],
      sdg: 17,
      state: 'Delhi',
      city: 'New Delhi',
      type: 'volunteer',
      commitment: 'internship',
      mode: 'hybrid',
      sort: 'closing',
      page: 2,
    }
    expect(readFilters(toSearchParams(filters))).toEqual(filters)
  })
})

describe('toApiPath', () => {
  it('asks for one page of results', () => {
    expect(toApiPath({ ...DEFAULTS, category: ['education'] })).toBe(`/opportunities?category=education&limit=${JOBS_PER_PAGE}`)
  })
})

describe('hasActiveFilters', () => {
  it('ignores the sort order and page', () => {
    expect(hasActiveFilters({ ...DEFAULTS, sort: 'closing', page: 4 })).toBe(false)
  })

  it.each(['q', 'sdg', 'state', 'city', 'type', 'commitment', 'mode'])('is true when %s is set', (key) => {
    expect(hasActiveFilters({ ...DEFAULTS, [key]: 'x' })).toBe(true)
  })

  it('is true when a cause is picked', () => {
    expect(hasActiveFilters({ ...DEFAULTS, category: ['education'] })).toBe(true)
  })
})

describe('activeFilterCount', () => {
  it('is 0 with nothing set, whatever the search, sort and page', () => {
    expect(activeFilterCount({ ...DEFAULTS, q: 'teacher', sort: 'closing', page: 2 })).toBe(0)
  })

  it('counts each cause, the UN goal, the state, the city, the type, the commitment and the work mode', () => {
    const filters = {
      ...DEFAULTS,
      category: ['education', 'healthcare'],
      sdg: 4,
      state: 'Maharashtra',
      city: 'Pune',
      type: 'job',
      commitment: 'full-time',
      mode: 'remote',
    }
    expect(activeFilterCount(filters)).toBe(8)
  })
})

describe('citiesApiPath', () => {
  it('asks for every city, or for one state’s', () => {
    expect(citiesApiPath('')).toBe('/opportunities/cities')
    expect(citiesApiPath('Tamil Nadu')).toBe('/opportunities/cities?state=Tamil+Nadu')
  })
})

describe('toggleCause', () => {
  it('adds a cause in the listed order', () => {
    expect(toggleCause(['healthcare'], 'education')).toEqual(['education', 'healthcare'])
  })

  it('takes out a cause that is there', () => {
    expect(toggleCause(['education', 'healthcare'], 'education')).toEqual(['healthcare'])
  })
})

describe('jobsQuery', () => {
  it('builds the listing query for causes and a type', () => {
    expect(jobsQuery({ causes: ['healthcare', 'education'], type: 'volunteer' })).toBe(
      '?category=education&category=healthcare&type=volunteer',
    )
  })

  it('is empty with no causes and no type', () => {
    expect(jobsQuery({ causes: [], type: null })).toBe('')
    expect(jobsQuery()).toBe('')
  })

  it('drops unknown causes and types', () => {
    expect(jobsQuery({ causes: ['space'], type: 'intern' })).toBe('')
  })
})
