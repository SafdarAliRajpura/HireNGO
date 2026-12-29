import { describe, expect, it } from 'vitest'
import { contactPage } from '../data/contact.js'
import { ApiError } from './api.js'
import { contactBody, contactFailure, emptyDraft, firstName, tidyMessage, topicFrom, validateContact } from './contact.js'

const errors = contactPage.form.errors
const DRAFT = {
  name: '  Asha   Rao ',
  email: ' asha@example.org ',
  topic: 'roles',
  message: 'I applied for the coordinator role.  \r\n\r\n\r\nHow do I know   it was read?',
  website: '',
}

describe('a draft', () => {
  it('starts empty, with a signed-in account’s name and email and the topic in the address', () => {
    expect(emptyDraft()).toEqual({ name: '', email: '', topic: '', message: '', website: '' })
    expect(emptyDraft({ user: { name: 'Asha Rao', email: 'asha@example.org' }, topic: 'ngo' })).toMatchObject({
      name: 'Asha Rao',
      email: 'asha@example.org',
      topic: 'ngo',
    })
  })

  it('reads only a known topic from the address', () => {
    expect(topicFrom(new URLSearchParams('topic=safety'))).toBe('safety')
    expect(topicFrom(new URLSearchParams('topic=billing'))).toBe('')
    expect(topicFrom(new URLSearchParams(''))).toBe('')
  })

  it('is sent tidied as the server keeps it, with the hidden field only when a bot filled it in', () => {
    expect(contactBody(DRAFT)).toEqual({
      name: 'Asha Rao',
      email: 'asha@example.org',
      topic: 'roles',
      message: 'I applied for the coordinator role.\n\nHow do I know it was read?',
    })
    expect(contactBody({ ...DRAFT, website: 'https://spam.example' }).website).toBe('https://spam.example')
    expect(tidyMessage('  a \n\n\n\n b  ')).toBe('a\n\nb')
  })

  it('thanks someone by their first name', () => {
    expect(firstName('  Asha   Rao ')).toBe('Asha')
    expect(firstName('')).toBe('')
  })
})

describe('checking a draft', () => {
  it('passes a complete one', () => {
    expect(validateContact(DRAFT)).toEqual({})
  })

  it('says what each field needs', () => {
    expect(validateContact(emptyDraft())).toEqual({
      name: errors.nameMissing,
      email: errors.email,
      topic: errors.topic,
      message: errors.messageMissing,
    })
    expect(validateContact({ ...DRAFT, name: 'A' }).name).toBe(errors.nameShort)
    expect(validateContact({ ...DRAFT, name: 'A'.repeat(81) }).name).toBe(errors.nameLong)
    expect(validateContact({ ...DRAFT, email: 'asha@' }).email).toBe(errors.email)
    expect(validateContact({ ...DRAFT, topic: 'billing' }).topic).toBe(errors.topic)
    expect(validateContact({ ...DRAFT, message: 'Too short.' }).message).toBe(errors.messageShort)
    expect(validateContact({ ...DRAFT, message: 'x'.repeat(3001) }).message).toBe(errors.messageLong)
  })
})

describe('a failed send', () => {
  it('puts the server’s field messages on the fields', () => {
    const error = new ApiError('Check the form.', 400, { fields: { email: 'Bad email.', status: 'Unknown field "status".' } })
    expect(contactFailure(error)).toEqual({ fields: { email: 'Bad email.' }, message: null })
  })

  it('keeps the server’s words for too many messages, and explains other failures', () => {
    expect(contactFailure(new ApiError('You have already sent several messages in the last hour.', 429)).message).toBe(
      'You have already sent several messages in the last hour.',
    )
    expect(contactFailure(new ApiError('', 0)).message).toEqual(expect.any(String))
    expect(contactFailure(new ApiError('Server error', 500)).message).not.toBe('Server error')
  })
})
