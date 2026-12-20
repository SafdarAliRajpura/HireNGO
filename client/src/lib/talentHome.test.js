import { describe, expect, it } from 'vitest'
import { appAreas } from '../data/appAreas.js'
import { causeNames, checklistSummary, itemPath, nextStep, onboardingStepPath, rolesIntro } from './talentHome.js'

const talent = appAreas.find((area) => area.id === 'talent')
const ITEMS = ['name', 'causes', 'skills', 'city', 'headline', 'background', 'cv']
const checklist = (...done) => ITEMS.map((item) => ({ item, points: 10, done: done.includes(item) }))

describe('nextStep', () => {
  it('asks to finish setting up before anything else', () => {
    expect(nextStep({ onboarded: false, checklist: checklist('name') })).toEqual({ kind: 'setUp' })
  })

  it('asks for the first item that is not done', () => {
    expect(nextStep({ onboarded: true, checklist: checklist('name', 'causes', 'city') })).toEqual({
      kind: 'item',
      item: 'skills',
    })
  })

  it('says when everything is in', () => {
    expect(nextStep({ onboarded: true, checklist: checklist(...ITEMS) })).toEqual({ kind: 'done' })
  })

  it('skips items it has no words for', () => {
    const list = [{ item: 'portfolio', points: 5, done: false }, ...checklist(...ITEMS)]
    expect(nextStep({ onboarded: true, checklist: list })).toEqual({ kind: 'done' })
  })
})

describe('itemPath', () => {
  it('opens the profile editor at the section that sets the item', () => {
    expect(itemPath(talent, 'name')).toBe('/app/profile?edit=basics')
    expect(itemPath(talent, 'headline')).toBe('/app/profile?edit=basics')
    expect(itemPath(talent, 'causes')).toBe('/app/profile?edit=looking')
    expect(itemPath(talent, 'skills')).toBe('/app/profile?edit=skills')
    expect(itemPath(talent, 'city')).toBe('/app/profile?edit=availability')
    expect(itemPath(talent, 'background')).toBe('/app/profile?edit=experience')
    expect(itemPath(talent, 'cv')).toBe('/app/profile?edit=cv')
  })

  it('falls back to the area home for an unknown item', () => {
    expect(itemPath(talent, 'portfolio')).toBe('/app')
  })
})

describe('onboardingStepPath', () => {
  it('links to the first step without a step', () => {
    expect(onboardingStepPath()).toBe('/onboarding/talent')
  })
})

describe('checklistSummary', () => {
  it('splits the items into done and missing', () => {
    expect(checklistSummary(checklist('name', 'causes'))).toEqual({
      done: ['name', 'causes'],
      missing: ['skills', 'city', 'headline', 'experience', 'CV'],
    })
  })
})

describe('causeNames', () => {
  it('joins the cause labels in the listed order', () => {
    expect(causeNames(['healthcare', 'education'])).toBe('Education and Healthcare')
    expect(causeNames(['environment', 'education', 'healthcare'])).toBe('Education, Healthcare and Environment')
  })

  it('is empty without causes', () => {
    expect(causeNames([])).toBe('')
  })
})

describe('rolesIntro', () => {
  it('names the kind of role and the causes', () => {
    expect(rolesIntro({ causes: ['education', 'healthcare'], type: 'volunteer' })).toBe(
      'Open volunteer roles in Education and Healthcare, newest first.',
    )
    expect(rolesIntro({ causes: ['education'], type: null })).toBe('Open roles in Education, newest first.')
  })

  it('speaks of every cause when none are picked', () => {
    expect(rolesIntro({ causes: [], type: 'job' })).toBe('The newest open paid roles across every cause.')
  })
})
