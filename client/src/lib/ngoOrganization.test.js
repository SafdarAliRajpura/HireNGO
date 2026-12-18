import { describe, expect, it } from 'vitest'
import { requestErrors } from '../data/account.js'
import { ngoOnboarding } from '../data/ngoOnboarding.js'
import { ApiError } from './api.js'
import {
  EMPTY_ORG_DRAFT,
  documentProblem,
  fileUrl,
  formatBytes,
  logoProblem,
  nextDocumentKind,
  ngoStartingStep,
  normalizeDarpanId,
  orgBody,
  orgDraftFrom,
  requestFailure,
  validateOrganization,
  validateVerification,
} from './ngoOrganization.js'

const [organizationCopy, verificationCopy] = ngoOnboarding.steps
const NOW = new Date('2026-12-18T10:00:00Z')

const DRAFT = {
  name: 'Seva Shiksha Trust',
  legalType: 'trust',
  causes: ['education', 'child-welfare'],
  description: 'Evening learning centres in Pune.',
  website: 'sevashiksha.org',
  city: 'Pune',
  state: 'Maharashtra',
  foundedYear: '2011',
  email: 'contact@sevashiksha.org',
  phone: '+91 98765 43210',
}

const ORG = {
  id: 'abc',
  name: 'Seva Shiksha Trust',
  legalType: 'trust',
  causes: ['child-welfare', 'education'],
  description: 'Evening learning centres in Pune.',
  website: 'https://sevashiksha.org/',
  city: 'Pune',
  state: 'Maharashtra',
  foundedYear: null,
  email: 'contact@sevashiksha.org',
  phone: '+91 98765 43210',
}

describe('orgDraftFrom and orgBody', () => {
  it('starts empty without an organization', () => {
    expect(orgDraftFrom(null)).toEqual(EMPTY_ORG_DRAFT)
  })

  it('keeps every field as text, causes in the listed order', () => {
    expect(orgDraftFrom(ORG)).toEqual({ ...DRAFT, website: 'https://sevashiksha.org/', foundedYear: '' })
  })

  it('sends the year as a number and empty optional fields as null', () => {
    expect(orgBody(DRAFT)).toMatchObject({ foundedYear: 2011, website: 'sevashiksha.org' })
    expect(orgBody({ ...DRAFT, foundedYear: ' ', website: '  ' })).toMatchObject({ foundedYear: null, website: null })
  })
})

describe('validateOrganization', () => {
  const errors = organizationCopy.errors

  it('passes a complete draft', () => {
    expect(validateOrganization(DRAFT, NOW)).toEqual({})
  })

  it('names every missing field', () => {
    expect(validateOrganization(EMPTY_ORG_DRAFT, NOW)).toEqual({
      name: errors.nameMissing,
      legalType: errors.legalTypeMissing,
      causes: errors.causesMissing,
      description: errors.descriptionMissing,
      city: errors.cityMissing,
      state: errors.stateMissing,
      email: errors.emailMissing,
      phone: errors.phoneMissing,
    })
  })

  it('checks lengths, formats and the founding year', () => {
    expect(
      validateOrganization(
        {
          ...DRAFT,
          name: 'x'.repeat(121),
          causes: ['education', 'healthcare', 'environment', 'child-welfare', 'animal-welfare'],
          description: 'd'.repeat(1001),
          website: 'not a site',
          foundedYear: '2027',
          email: 'nobody',
          phone: '12345',
        },
        NOW,
      ),
    ).toEqual({
      name: errors.nameTooLong,
      causes: errors.causesTooMany,
      description: errors.descriptionTooLong,
      website: errors.websiteInvalid,
      foundedYear: errors.foundedYearInvalid(2026),
      email: errors.emailInvalid,
      phone: errors.phoneInvalid,
    })
  })

  it('accepts a landline with an area code and a full web address', () => {
    expect(validateOrganization({ ...DRAFT, phone: '020-2567 8901', website: 'http://www.example.org/about' }, NOW)).toEqual({})
  })
})

describe('files', () => {
  const MB = 1024 * 1024

  it('takes a PNG, JPG or WebP logo of up to 1 MB', () => {
    expect(logoProblem({ type: 'image/webp', size: MB })).toBeNull()
    expect(logoProblem({ type: 'image/svg+xml', size: 10 })).toBe(organizationCopy.errors.logoType)
    expect(logoProblem({ type: 'image/png', size: MB + 1 })).toBe(organizationCopy.errors.logoTooLarge)
  })

  it('takes a PDF, JPG or PNG document of up to 10 MB', () => {
    expect(documentProblem({ type: 'application/pdf', size: 10 * MB })).toBeNull()
    expect(documentProblem({ type: 'image/webp', size: 10 })).toBe(verificationCopy.errors.documentType)
    expect(documentProblem({ type: 'application/pdf', size: 10 * MB + 1 })).toBe(verificationCopy.errors.documentTooLarge)
  })

  it('formats sizes', () => {
    expect(formatBytes(200)).toBe('1 KB')
    expect(formatBytes(240 * 1024)).toBe('240 KB')
    expect(formatBytes(1.44 * MB)).toBe('1.4 MB')
  })
})

describe('validateVerification', () => {
  const errors = verificationCopy.errors
  const registration = [{ kind: 'registration' }]

  it('reads the Darpan ID in capitals without spaces', () => {
    expect(normalizeDarpanId(' mh / 2019 / 0123456 ')).toBe('MH/2019/0123456')
  })

  it('saves empty details, but not a malformed Darpan ID', () => {
    expect(validateVerification({ darpanId: '', registrationNumber: '', documents: [] })).toEqual({})
    expect(validateVerification({ darpanId: 'MH-2019-123', registrationNumber: '', documents: [] })).toEqual({
      darpanId: errors.darpanIdInvalid,
    })
  })

  it('needs everything to submit', () => {
    expect(validateVerification({ darpanId: '', registrationNumber: ' ', documents: [{ kind: '80g' }] }, { submitting: true })).toEqual({
      darpanId: errors.darpanIdMissing,
      registrationNumber: errors.registrationNumberMissing,
      documents: errors.documentsMissing,
    })
    expect(
      validateVerification({ darpanId: 'mh/2019/0123456', registrationNumber: 'E-1', documents: registration }, { submitting: true }),
    ).toEqual({})
  })

  it('keeps the registration number to 60 characters', () => {
    expect(validateVerification({ darpanId: '', registrationNumber: 'r'.repeat(61), documents: [] })).toEqual({
      registrationNumber: errors.registrationNumberTooLong,
    })
  })
})

describe('requestFailure', () => {
  it('keeps field messages for the step', () => {
    const error = new ApiError('Some details need fixing.', 400, {
      code: 'VALIDATION_FAILED',
      fields: { phone: 'Bad phone.', verified: 'Unknown field.' },
    })
    expect(requestFailure(error, ['phone', 'email'])).toEqual({ fields: { phone: 'Bad phone.' }, message: null })
  })

  it('falls back to a general message when no field is on the step', () => {
    const error = new ApiError('x', 400, { code: 'VALIDATION_FAILED', fields: { verified: 'Unknown field.' } })
    expect(requestFailure(error, ['phone'])).toEqual({ fields: {}, message: ngoOnboarding.refused })
  })

  it('shows messages the server writes for people', () => {
    const error = new ApiError('This file is larger than 1 MB. Choose a smaller one.', 413, { code: 'FILE_TOO_LARGE' })
    expect(requestFailure(error, [])).toEqual({ fields: {}, message: error.message })
  })

  it('explains other failures in general terms', () => {
    expect(requestFailure(new ApiError('Could not reach the server.', 0), [])).toEqual({
      fields: {},
      message: requestErrors.offline,
    })
    expect(requestFailure(new ApiError('boom', 500, { code: 'INTERNAL' }), []).message).toBe(requestErrors.unknown)
  })
})

describe('ngoStartingStep', () => {
  it('opens the named step once the organization exists', () => {
    expect(ngoStartingStep('verification', true)).toBe(1)
    expect(ngoStartingStep('first-role', true)).toBe(2)
    expect(ngoStartingStep(null, true)).toBe(0)
  })

  it('always opens the first step before the organization exists', () => {
    expect(ngoStartingStep('verification', false)).toBe(0)
  })
})

describe('fileUrl', () => {
  it('links to the API redirect for the file', () => {
    expect(fileUrl('65a1')).toBe('/api/v1/files/65a1/open')
  })
})

describe('nextDocumentKind', () => {
  const sent = (...kinds) => kinds.map((kind, index) => ({ kind, file: { id: String(index) } }))

  it('offers the registration certificate first, then each certificate not sent yet', () => {
    expect(nextDocumentKind([])).toBe('registration')
    expect(nextDocumentKind(sent('registration'))).toBe('12a')
    expect(nextDocumentKind(sent('registration', '12a', '80g'))).toBe('12ab')
    expect(nextDocumentKind(sent('12a'))).toBe('registration')
  })

  it('offers "other" once every certificate is in', () => {
    expect(nextDocumentKind(sent('registration', '12a', '12ab', '80g', 'csr1', 'fcra'))).toBe('other')
    expect(nextDocumentKind(sent('registration', '12a', '12ab', '80g', 'csr1', 'fcra', 'other'))).toBe('other')
  })
})
