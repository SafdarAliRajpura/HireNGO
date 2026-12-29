import { describe, expect, it } from 'vitest'
import {
  NO_FELLOWSHIP_FILTERS,
  fellowshipFilterCount,
  fellowshipsApiPath,
  readFellowshipFilters,
  toFellowshipSearchParams,
} from './fellowshipFilters.js'

const read = (query) => readFellowshipFilters(new URLSearchParams(query))

describe('readFellowshipFilters', () => {
  it('reads the stipend, length, start and who can apply with the filters every role has, and no type', () => {
    const filters = read('q=health&category=healthcare&stipend=20000&duration=6-12&starts=3&openTo=graduates&type=job&page=2')
    expect(filters).toMatchObject({
      q: 'health',
      category: ['healthcare'],
      stipend: '20000',
      duration: '6-12',
      starts: '3',
      openTo: 'graduates',
      page: 2,
    })
    expect(filters).not.toHaveProperty('type')
  })

  it('drops values it does not know', () => {
    expect(read('stipend=12345&duration=1-3&starts=12&openTo=everyone')).toMatchObject({
      stipend: '',
      duration: '',
      starts: '',
      openTo: '',
    })
  })
})

describe('toFellowshipSearchParams', () => {
  it('leaves out defaults and puts the sort and page last', () => {
    const params = toFellowshipSearchParams({ ...read(''), sdg: 3, stipend: '30000', openTo: 'professionals', sort: 'closing', page: 2 })
    expect(params.toString()).toBe('sdg=3&stipend=30000&openTo=professionals&sort=closing&page=2')
    expect(toFellowshipSearchParams(read('')).toString()).toBe('')
  })

  it('round-trips through readFellowshipFilters', () => {
    const filters = read(
      'q=climate&category=environment&state=Karnataka&city=Bengaluru&stipend=15000&duration=13-18&starts=6&openTo=postgraduates&commitment=full-time&mode=hybrid&sort=closing&page=2',
    )
    expect(read(toFellowshipSearchParams(filters))).toEqual(filters)
  })

  it('asks the fellowships API for a page of 12', () => {
    expect(fellowshipsApiPath({ ...read(''), duration: '19-24' })).toBe('/fellowships?duration=19-24&limit=12')
  })
})

describe('fellowshipFilterCount', () => {
  it('counts each cause and every other filter that is set, but not the search, sort or page', () => {
    expect(fellowshipFilterCount(read('q=x&sort=closing&page=2'))).toBe(0)
    expect(fellowshipFilterCount(read('category=education&category=healthcare&stipend=20000&duration=6-12&starts=3&openTo=students'))).toBe(6)
    expect(fellowshipFilterCount({ ...read('stipend=20000&openTo=students'), ...NO_FELLOWSHIP_FILTERS })).toBe(0)
  })
})
