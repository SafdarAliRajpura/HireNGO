// The scam checks' rules (docs/MVP_SPEC.md, 6.6): what they match in a role's text and pay, and
// what they leave alone.
import { describe, expect, it } from 'vitest'
import { newFlags, payFlags, rulesOf, scamFlags, textFlags } from '../src/services/roleReview.js'

/** The [rule, match] pairs the checks find in one line of a role's summary. */
const found = (text) => textFlags({ title: 'Tutor', summary: text }).map((flag) => [flag.rule, flag.match])

describe('the fee rule', () => {
  it.each([
    ['Pay a registration fee of Rs 500 to apply', 'registration fee'],
    ['A refundable security deposit is needed', 'security deposit'],
    ['Rs. 1500/- processing fee', 'processing fee'],
    ['Registration charges of ₹999 apply', 'Registration charges'],
    ['Send the advance payment first', 'advance payment'],
    ['Pay to apply: just 200 rupees', 'Pay to apply'],
    ['You must pay ₹500 to register', 'pay ₹500 to'],
    ['A deposit of ₹2,000 holds your seat', 'deposit of ₹2,000'],
    ['Fees jama karni hogi before joining', 'Fees jama'],
    ['पंजीकरण शुल्क 500 रुपये', 'शुल्क'],
  ])('matches "%s"', (text, match) => {
    expect(found(text)).toContainEqual(['fee', match])
  })

  it.each([
    'We cover your training and travel costs',
    'Help students fill admission forms and pay school fees on time',
    'A stipend of ₹12,000 a month',
  ])('leaves "%s" alone', (text) => {
    expect(found(text)).toEqual([])
  })
})

describe('the payment-id rule', () => {
  it('matches UPI IDs and payment links, not email addresses', () => {
    expect(found('Send it to seva@okaxis today')).toEqual([['payment-id', 'seva@okaxis']])
    expect(found('Pay here: https://rzp.io/l/abc123')).toEqual([['payment-id', 'rzp.io/l/abc123']])
    expect(found('upi://pay?pa=seva@ybl')).toContainEqual(['payment-id', 'upi://pay?pa=seva@ybl'])
    expect(found('Write to jobs@sevatrust.org')).toEqual([])
  })
})

describe('the contact rule', () => {
  it('matches phone numbers, personal email addresses and messaging links', () => {
    expect(found('Call 98765 43210 or +91-9876543210')).toEqual([
      ['contact', '98765 43210'],
      ['contact', '+91-9876543210'],
    ])
    expect(found('Office: 020-24567890')).toEqual([['contact', '020-24567890']])
    expect(found('Email asha.rao@gmail.com for details')).toEqual([['contact', 'asha.rao@gmail.com']])
    expect(found('Join https://chat.whatsapp.com/AbCdEf')).toEqual([['contact', 'chat.whatsapp.com/AbCdEf']])
  })

  it('leaves amounts, dates, ages and registration numbers alone', () => {
    for (const text of ['Rs 6,00,000 a year', 'From 2026-27', 'Children aged 6 to 14', 'Darpan ID MH/2019/0123456', 'Up to 9876 books']) {
      expect(found(text)).toEqual([])
    }
  })
})

describe('where the checks look', () => {
  it('reads every part of the role, and says where each match is', () => {
    const flags = textFlags({
      title: 'Tutor',
      summary: 'Teach maths.',
      description: ['We teach after school.', 'A registration fee applies.'],
      benefits: ['Call 98765 43210'],
      questions: [{ prompt: 'Will you pay the kit fee?', options: [] }, { prompt: 'Pick one', options: ['Yes', 'seva@paytm'] }],
    })
    expect(flags.map(({ rule, field }) => [rule, field])).toEqual([
      ['fee', 'description.1'],
      ['contact', 'benefits.0'],
      ['fee', 'questions.0.prompt'],
      ['payment-id', 'questions.1.options.1'],
    ])
  })
})

describe('the pay-outlier rule', () => {
  it('flags paid roles under ₹5,000 or over ₹3,00,000 a month, counting a year as 12 months', () => {
    expect(payFlags({ type: 'job', pay: { min: 3000, period: 'month' } })).toEqual([
      { rule: 'pay-outlier', field: 'pay', match: '₹3,000 a month' },
    ])
    expect(payFlags({ type: 'job', pay: { min: 20000, max: 400000, period: 'month' } })[0].match).toBe('₹4,00,000 a month')
    expect(payFlags({ type: 'job', pay: { min: 4000000, period: 'year' } })[0].match).toBe('₹40,00,000 a year')
    expect(payFlags({ type: 'job', pay: { min: 60000, max: 3600000, period: 'year' } })).toEqual([])
    expect(payFlags({ type: 'job', pay: { min: 5000, max: 300000, period: 'month' } })).toEqual([])
    expect(payFlags({ type: 'volunteer', pay: null })).toEqual([])
  })
})

describe('putting the flags together', () => {
  it('adds the repeat flag when asked, and lists each rule once in order', () => {
    const flags = scamFlags({ title: 'Tutor', summary: 'Call 98765 43210 and pay the form fee' }, { repeat: true })
    expect(rulesOf(flags)).toEqual(['fee', 'contact', 'repeat'])
    expect(flags.at(-1)).toEqual({ rule: 'repeat', field: null, match: null })
  })

  it('keeps only what an edit added', () => {
    const before = scamFlags({ title: 'Tutor', summary: 'Call 98765 43210', type: 'job', pay: { min: 3000 } })
    const after = scamFlags({
      title: 'Tutor',
      summary: 'Call 98765 43210. A refundable deposit holds your seat.',
      description: ['Ring 98765 43210 after six'],
      type: 'job',
      pay: { min: 3000 },
    })
    expect(newFlags(before, after).map((flag) => [flag.rule, flag.match])).toEqual([['fee', 'refundable deposit']])
  })
})
