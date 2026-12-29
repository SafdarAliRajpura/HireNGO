import { describe, expect, it } from 'vitest'
import {
  answerParagraphs,
  faqCounts,
  faqLink,
  markedWords,
  questionKeyTarget,
  readFaqParams,
  searchFaqs,
  searchWords,
  shownAudience,
  slugFromHash,
  toFaqSearchParams,
} from './faq.js'

const ITEMS = [
  { slug: 'what-is-hirengo', audience: 'everyone', question: 'What is HireNGO?', answer: 'It connects NGOs with people.' },
  { slug: 'how-do-i-apply', audience: 'talent', question: 'How do I apply?', answer: 'Open the role and choose Apply now.' },
  { slug: 'pay-a-fee', audience: 'talent', question: 'A role asks me to pay a fee.', answer: 'Don’t pay. Tell us.' },
  { slug: 'verification', audience: 'ngo', question: 'How long does verification take?', answer: 'Two working days, with your Darpan ID.' },
]

describe('the address', () => {
  it('reads the group and search, ignoring an unknown group', () => {
    expect(readFaqParams(new URLSearchParams('for=talent&q=%20fee%20'))).toEqual({ audience: 'talent', q: 'fee' })
    expect(readFaqParams(new URLSearchParams('for=staff'))).toEqual({ audience: null, q: '' })
    expect(readFaqParams(new URLSearchParams(`q=${'a'.repeat(150)}`)).q).toHaveLength(100)
  })

  it('writes only what is set', () => {
    expect(String(toFaqSearchParams({ audience: 'ngo', q: 'darpan id' }))).toBe('for=ngo&q=darpan+id')
    expect(String(toFaqSearchParams({ audience: null, q: '' }))).toBe('')
  })

  it('reads the linked question from the hash', () => {
    expect(slugFromHash('#how-do-i-apply')).toBe('how-do-i-apply')
    expect(slugFromHash('')).toBe('')
    expect(slugFromHash('#%E0%A4')).toBe('%E0%A4')
  })

  it('shows the group in the address, else the linked question’s, else the first', () => {
    expect(shownAudience('ngo', ITEMS, 'how-do-i-apply')).toBe('ngo')
    expect(shownAudience(null, ITEMS, 'how-do-i-apply')).toBe('talent')
    expect(shownAudience(null, ITEMS, 'gone')).toBe('everyone')
    expect(shownAudience(null, null, 'how-do-i-apply')).toBe('everyone')
  })

  it('builds a link to one question', () => {
    expect(faqLink('how-do-i-apply', 'https://hirengo.example')).toBe('https://hirengo.example/faq#how-do-i-apply')
  })
})

describe('searching', () => {
  it('splits and folds the words', () => {
    expect(searchWords('  Darpan   ID ')).toEqual(['darpan', 'id'])
    expect(searchWords('Café')).toEqual(['cafe'])
    expect(markedWords('a fee')).toEqual(['fee'])
  })

  it('keeps questions whose question or answer has every word, in order', () => {
    expect(searchFaqs(ITEMS, 'apply').map((item) => item.slug)).toEqual(['how-do-i-apply'])
    expect(searchFaqs(ITEMS, 'darpan VERIFICATION').map((item) => item.slug)).toEqual(['verification'])
    expect(searchFaqs(ITEMS, 'pay tell').map((item) => item.slug)).toEqual(['pay-a-fee'])
    expect(searchFaqs(ITEMS, 'fee darpan')).toEqual([])
    expect(searchFaqs(ITEMS, '   ')).toBe(ITEMS)
  })

  it('counts each group', () => {
    expect(faqCounts(ITEMS)).toEqual({ everyone: 1, talent: 2, ngo: 1 })
    expect(faqCounts([])).toEqual({ everyone: 0, talent: 0, ngo: 0 })
  })
})

describe('answers', () => {
  it('split into paragraphs at blank lines', () => {
    expect(answerParagraphs('One.\n\nTwo,\nstill two.\n \nThree.')).toEqual(['One.', 'Two,\nstill two.', 'Three.'])
    expect(answerParagraphs('Just one.')).toEqual(['Just one.'])
  })
})

describe('moving between questions with the keys', () => {
  it('steps down and up, wrapping round at the ends', () => {
    expect(questionKeyTarget('ArrowDown', 0, 3)).toBe(1)
    expect(questionKeyTarget('ArrowDown', 2, 3)).toBe(0)
    expect(questionKeyTarget('ArrowUp', 1, 3)).toBe(0)
    expect(questionKeyTarget('ArrowUp', 0, 3)).toBe(2)
  })

  it('jumps to the first and last with Home and End', () => {
    expect(questionKeyTarget('Home', 2, 3)).toBe(0)
    expect(questionKeyTarget('End', 0, 3)).toBe(2)
  })

  it('ignores other keys, and focus outside the questions', () => {
    expect(questionKeyTarget('Enter', 0, 3)).toBeNull()
    expect(questionKeyTarget('ArrowDown', -1, 3)).toBeNull()
    expect(questionKeyTarget('ArrowDown', 0, 0)).toBeNull()
  })
})
