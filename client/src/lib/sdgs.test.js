import { describe, expect, it } from 'vitest'
import { sdgs } from '../data/sdgs.js'
import { contrastRatio, readableInk } from './color.js'
import { SDG_IDS, allSdgs, pickSdg, sdgOf, sortSdgs, toggleSdg } from './sdgs.js'

describe('the UN goals', () => {
  it('has all 17, numbered 1 to 17 in order', () => {
    expect(SDG_IDS).toEqual(Array.from({ length: 17 }, (_, index) => index + 1))
    expect(sdgs.map((goal) => goal.id)).toEqual(SDG_IDS)
  })

  it('prints each number in an ink that keeps WCAG AA on the goal’s colour', () => {
    for (const goal of allSdgs()) {
      expect(goal.ink).toBe(readableInk(goal.colour))
      expect(contrastRatio(goal.ink, goal.colour)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('looks a goal up by number', () => {
    expect(sdgOf(4)).toMatchObject({ id: 4, name: 'Quality Education' })
    expect(sdgOf('13')).toMatchObject({ id: 13, name: 'Climate Action' })
    expect(sdgOf(18)).toBeNull()
  })
})

describe('pickSdg', () => {
  it('reads a goal number from the URL', () => {
    expect(pickSdg('4')).toBe(4)
    expect(pickSdg('17')).toBe(17)
  })

  it.each([null, '', '0', '18', '4.5', ' 4', 'four'])('drops %j', (value) => {
    expect(pickSdg(value)).toBe('')
  })
})

describe('picked lists', () => {
  it('keeps known goals once each, lowest first', () => {
    expect(sortSdgs([16, 4, 4, 99])).toEqual([4, 16])
  })

  it('adds and takes out a goal', () => {
    expect(toggleSdg([13], 4, true)).toEqual([4, 13])
    expect(toggleSdg([4, 13], 4, false)).toEqual([13])
  })
})
