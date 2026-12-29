import { describe, expect, it } from 'vitest'
import { adminFaq } from '../data/adminFaq.js'
import { ApiError } from './api.js'
import {
  draftFrom,
  emptyDraft,
  faqBody,
  faqChanges,
  faqFailure,
  groupSearch,
  groupSizes,
  tidyAnswer,
  validateFaq,
} from './adminFaq.js'

const errors = adminFaq.form.errors
const FAQ = {
  id: 'f1',
  slug: 'how-do-i-apply',
  audience: 'talent',
  question: 'How do I apply for a role?',
  answer: 'Open the role and choose Apply now.\n\nNo account needed.',
  visible: true,
}

describe('drafts', () => {
  it('start empty for a group, or from a question', () => {
    expect(emptyDraft('ngo')).toEqual({ audience: 'ngo', question: '', answer: '' })
    expect(draftFrom(FAQ)).toEqual({ audience: 'talent', question: FAQ.question, answer: FAQ.answer })
  })

  it('are tidied as the server tidies them', () => {
    expect(tidyAnswer('  One  line. \r\n\r\n\r\n\r\nTwo\t lines.  ')).toBe('One line.\n\nTwo lines.')
    expect(faqBody({ audience: 'ngo', question: '  Who   can post? ', answer: 'Registered NGOs.\n\n\n' })).toEqual({
      audience: 'ngo',
      question: 'Who can post?',
      answer: 'Registered NGOs.',
    })
  })

  it('send only the fields that change', () => {
    expect(faqChanges(FAQ, { ...draftFrom(FAQ), question: ' How do I apply for a role? ' })).toEqual({})
    expect(faqChanges(FAQ, { ...draftFrom(FAQ), audience: 'everyone', answer: 'Choose Apply now.  ' })).toEqual({
      audience: 'everyone',
      answer: 'Choose Apply now.',
    })
  })
})

describe('checking a draft', () => {
  it('passes a good one', () => {
    expect(validateFaq(draftFrom(FAQ))).toEqual({})
  })

  it('asks for each part, in the form’s order', () => {
    const problems = validateFaq({ audience: '', question: '  ', answer: '\n\n' })
    expect(problems).toEqual({ audience: errors.audience, question: errors.questionMissing, answer: errors.answerMissing })
    expect(Object.keys(problems)).toEqual(['audience', 'question', 'answer'])
  })

  it('keeps the question and answer within their lengths', () => {
    expect(validateFaq({ ...FAQ, question: 'Why?' }).question).toBe(errors.questionShort)
    expect(validateFaq({ ...FAQ, question: 'q'.repeat(161) }).question).toBe(errors.questionLong)
    expect(validateFaq({ ...FAQ, question: `${'q'.repeat(159)}?` })).toEqual({})
    expect(validateFaq({ ...FAQ, answer: 'Yes.' }).answer).toBe(errors.answerShort)
    expect(validateFaq({ ...FAQ, answer: 'a'.repeat(2001) }).answer).toBe(errors.answerLong)
  })
})

describe('the groups', () => {
  it('count every question, hidden ones too', () => {
    expect(groupSizes([FAQ, { ...FAQ, visible: false }, { ...FAQ, audience: 'ngo' }])).toEqual({ everyone: 0, talent: 2, ngo: 1 })
  })

  it('link the first group without a search', () => {
    expect(groupSearch('everyone')).toBe('')
    expect(groupSearch('ngo')).toBe('?for=ngo')
  })
})

describe('a refused request', () => {
  it('puts field messages on the form’s fields', () => {
    const error = new ApiError('Some details need fixing.', 400, {
      code: 'VALIDATION_FAILED',
      fields: { question: 'Write the question.', slug: 'Unknown field "slug".' },
    })
    expect(faqFailure(error)).toEqual({ fields: { question: 'Write the question.' }, message: null })
  })

  it('shows the server’s own message for a full group or a missing question', () => {
    const full = new ApiError('A group holds at most 50 questions, counting hidden ones.', 409, { code: 'FAQ_GROUP_FULL' })
    expect(faqFailure(full)).toEqual({ fields: {}, message: full.message })
    const gone = new ApiError('There is no such question.', 404, { code: 'NOT_FOUND' })
    expect(faqFailure(gone).message).toBe('There is no such question.')
  })

  it('explains a lost connection in its own words', () => {
    expect(faqFailure(new ApiError('Could not reach the server.', 0)).message).not.toBe('Could not reach the server.')
  })
})
