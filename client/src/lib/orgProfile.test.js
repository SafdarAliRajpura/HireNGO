import { describe, expect, it } from 'vitest'
import { orgProfile } from '../data/orgProfile.js'
import { ApiError } from './api.js'
import {
  displayUrl,
  impactRow,
  previewOf,
  sectionBody,
  sectionDraft,
  sectionFailure,
  socialLink,
  validateSection,
  websiteLink,
} from './orgProfile.js'

const errors = orgProfile.errors
const NOW = new Date('2026-12-19T10:00:00Z')

const ORG = {
  id: 'org1',
  name: 'Seva Shiksha Trust',
  legalType: 'trust',
  description: 'Evening learning centres for first-generation learners.',
  mission: '',
  impact: [{ value: '1,200', label: 'children taught' }],
  statesServed: ['Maharashtra', 'Goa'],
  website: 'https://sevashiksha.org',
  social: { facebook: '', instagram: 'https://instagram.com/seva', linkedin: '', x: '', youtube: '' },
  email: 'contact@sevashiksha.org',
  phone: '+91 98765 43210',
  city: 'Pune',
  state: 'Maharashtra',
  foundedYear: 2011,
  causes: ['child-welfare', 'education'],
  sdgs: [16, 4],
  logo: null,
  verification: { status: 'unsubmitted' },
}

describe('section drafts and bodies', () => {
  it('drafts each section from the saved profile, as input text', () => {
    expect(sectionDraft('basics', ORG)).toEqual({
      name: 'Seva Shiksha Trust',
      legalType: 'trust',
      city: 'Pune',
      state: 'Maharashtra',
      foundedYear: '2011',
    })
    expect(sectionDraft('reach', ORG)).toEqual({
      causes: ['education', 'child-welfare'],
      sdgs: [4, 16],
      statesServed: ['Goa', 'Maharashtra'],
    })
    expect(sectionDraft('impact', ORG).impact).toEqual([expect.objectContaining({ value: '1,200', label: 'children taught' })])
    expect(sectionDraft('links', ORG).social.instagram).toBe('https://instagram.com/seva')
    expect(sectionDraft('logo', ORG)).toEqual({ file: null, remove: false })
  })

  it('sends only the section’s fields, leaving out blank impact rows', () => {
    expect(sectionBody('basics', { ...sectionDraft('basics', ORG), foundedYear: ' ' })).toEqual({
      name: 'Seva Shiksha Trust',
      legalType: 'trust',
      city: 'Pune',
      state: 'Maharashtra',
      foundedYear: null,
    })
    const impact = [impactRow('40+', 'villages'), impactRow(' ', ''), impactRow('12', 'schools')]
    expect(sectionBody('impact', { impact })).toEqual({
      impact: [
        { value: '40+', label: 'villages' },
        { value: '12', label: 'schools' },
      ],
    })
    const links = sectionBody('links', { website: '  ', social: { ...sectionDraft('links', ORG).social, x: ' x.com/seva ' } })
    expect(links).toEqual({
      website: null,
      social: { facebook: null, instagram: 'https://instagram.com/seva', linkedin: null, x: 'x.com/seva', youtube: null },
    })
  })

  it('gives each impact row its own key', () => {
    expect(impactRow().key).not.toBe(impactRow().key)
  })
})

describe('validateSection', () => {
  it('keeps the onboarding checks for the fields it shares', () => {
    const problems = validateSection('basics', { ...sectionDraft('basics', ORG), name: ' ', foundedYear: '3000' }, ORG, NOW)
    expect(Object.keys(problems)).toEqual(['name', 'foundedYear'])
    expect(validateSection('contact', { email: 'nope', phone: '12' }, ORG, NOW)).toEqual({
      email: expect.any(String),
      phone: expect.any(String),
    })
    expect(validateSection('reach', { causes: [], sdgs: [4], statesServed: [] }, ORG, NOW)).toEqual({ causes: expect.any(String) })
  })

  it('needs at least one UN goal', () => {
    expect(validateSection('reach', { causes: ['education'], sdgs: [], statesServed: [] }, ORG, NOW)).toEqual({
      sdgs: errors.sdgsMissing,
    })
  })

  it('limits the mission to 160 characters', () => {
    expect(validateSection('story', { mission: 'x'.repeat(161), description: 'Fine.' }, ORG, NOW)).toEqual({
      mission: errors.missionTooLong,
    })
    expect(validateSection('story', { mission: '', description: 'Fine.' }, ORG, NOW)).toEqual({})
  })

  it('checks each impact figure that is filled in, by its row', () => {
    const impact = [impactRow('', ''), impactRow('many', 'children'), impactRow('1,234,567,890,123', 'a'), impactRow('40+', 'villages')]
    expect(validateSection('impact', { impact }, ORG, NOW)).toEqual({
      'impact.1.value': errors.impactValueMissing,
      'impact.2.value': errors.impactValueTooLong,
      'impact.2.label': errors.impactLabelMissing,
    })
  })

  it('needs each social page on its own network', () => {
    const social = { facebook: 'example.org/seva', instagram: 'instagram.com', linkedin: '', x: 'twitter.com/seva', youtube: 'youtu.be/abc' }
    expect(validateSection('links', { website: 'not a site', social }, ORG, NOW)).toEqual({
      website: expect.any(String),
      'social.facebook': errors.social.facebook,
      'social.instagram': errors.social.instagram,
    })
  })
})

describe('links', () => {
  it('reads social pages and websites as the server saves them', () => {
    expect(socialLink('instagram', 'instagram.com/seva')).toBe('https://instagram.com/seva')
    expect(socialLink('facebook', 'https://m.facebook.com/seva')).toBe('https://m.facebook.com/seva')
    expect(socialLink('linkedin', 'https://in.linkedin.com/company/seva')).toBe('https://in.linkedin.com/company/seva')
    expect(socialLink('facebook', 'https://facebook.com.evil.example/seva')).toBeNull()
    expect(socialLink('youtube', 'youtube.com')).toBeNull()
    expect(socialLink('x', '  ')).toBe('')
    expect(websiteLink('Example.org/')).toBe('https://example.org')
    expect(websiteLink('example.org/about/')).toBe('https://example.org/about/')
    expect(websiteLink('nope')).toBeNull()
  })

  it('shows an address without its scheme and www', () => {
    expect(displayUrl('https://www.sevashiksha.org/about/')).toBe('sevashiksha.org/about')
    expect(displayUrl('https://sevashiksha.org')).toBe('sevashiksha.org')
  })
})

describe('sectionFailure', () => {
  it('keeps the section’s field errors, moving impact rows past blank ones', () => {
    const draft = { impact: [impactRow('', ''), impactRow('10', 'schools'), impactRow('x', 'y')] }
    const error = new ApiError('Some details need fixing.', 400, {
      code: 'VALIDATION_FAILED',
      fields: { 'impact.1.value': 'Enter the figure.', name: 'Not this section.' },
    })
    expect(sectionFailure('impact', error, draft)).toEqual({ fields: { 'impact.2.value': 'Enter the figure.' }, message: null })
  })

  it('falls back to one message when no field is the section’s', () => {
    const error = new ApiError('Elsewhere.', 400, { code: 'VALIDATION_FAILED', fields: { name: 'Elsewhere.' } })
    expect(sectionFailure('links', error, { website: '', social: {} })).toEqual({ fields: {}, message: orgProfile.refused })
  })
})

describe('previewOf', () => {
  it('lays open drafts over the saved profile, leaving out what cannot be shown yet', () => {
    const view = previewOf(ORG, {
      story: { mission: '  Every child reads. ', description: 'New story.' },
      impact: { impact: [impactRow('40+', 'villages'), impactRow('7', '')] },
      links: { website: 'nope', social: { ...sectionDraft('links', ORG).social, x: 'x.com/seva', facebook: 'example.org' } },
      basics: { ...sectionDraft('basics', ORG), name: '', foundedYear: '20' },
      logo: null,
    })
    expect(view).toMatchObject({
      name: 'Seva Shiksha Trust',
      foundedYear: null,
      mission: 'Every child reads.',
      description: 'New story.',
      impact: [{ value: '40+', label: 'villages' }],
      website: '',
      social: { x: 'https://x.com/seva', facebook: '', instagram: 'https://instagram.com/seva' },
      email: ORG.email,
    })
    expect(previewOf(ORG)).toBe(ORG)
  })
})
