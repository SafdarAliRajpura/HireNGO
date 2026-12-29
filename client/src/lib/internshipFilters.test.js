import { describe, expect, it } from 'vitest'
import {
  NO_INTERNSHIP_FILTERS,
  internshipFilterCount,
  internshipsApiPath,
  readInternshipFilters,
  toInternshipSearchParams,
} from './internshipFilters.js'

const read = (query) => readInternshipFilters(new URLSearchParams(query))

describe('readInternshipFilters', () => {
  it('reads the stipend, credit and length with the filters every role has, and no type', () => {
    const filters = read('q=survey&category=environment&stipend=5000&credit=yes&duration=1-3&mode=on-site&type=job&page=2')
    expect(filters).toMatchObject({
      q: 'survey',
      category: ['environment'],
      stipend: '5000',
      credit: 'yes',
      duration: '1-3',
      mode: 'on-site',
      page: 2,
    })
    expect(filters).not.toHaveProperty('type')
  })

  it('drops values it does not know', () => {
    expect(read('stipend=7000&credit=no&duration=forever')).toMatchObject({ stipend: '', credit: '', duration: '' })
  })
})

describe('toInternshipSearchParams', () => {
  it('leaves out defaults and puts the sort and page last', () => {
    const params = toInternshipSearchParams({ ...read(''), sdg: 4, stipend: 'paid', duration: '3-6', sort: 'closing', page: 3 })
    expect(params.toString()).toBe('sdg=4&stipend=paid&duration=3-6&sort=closing&page=3')
    expect(toInternshipSearchParams(read('')).toString()).toBe('')
  })

  it('round-trips through readInternshipFilters', () => {
    const filters = read('q=health&category=healthcare&state=Uttar+Pradesh&city=Lucknow&stipend=10000&credit=yes&duration=up-to-1&commitment=part-time&mode=hybrid&sort=closing&page=2')
    expect(read(toInternshipSearchParams(filters))).toEqual(filters)
  })

  it('asks the internships API for a page of 12', () => {
    expect(internshipsApiPath({ ...read(''), credit: 'yes' })).toBe('/internships?credit=yes&limit=12')
  })
})

describe('internshipFilterCount', () => {
  it('counts each cause and every other filter that is set, but not the search, sort or page', () => {
    expect(internshipFilterCount(read('q=x&sort=closing&page=2'))).toBe(0)
    expect(internshipFilterCount(read('category=education&category=healthcare&stipend=paid&credit=yes&duration=1-3&mode=remote'))).toBe(6)
    expect(internshipFilterCount({ ...read('stipend=paid&credit=yes'), ...NO_INTERNSHIP_FILTERS })).toBe(0)
  })
})
