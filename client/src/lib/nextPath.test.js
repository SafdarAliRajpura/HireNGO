import { describe, expect, it } from 'vitest'
import { loginPath, safeNextPath } from './nextPath.js'

describe('safeNextPath', () => {
  it('keeps paths on this site, with their query and hash', () => {
    expect(safeNextPath('/app')).toBe('/app')
    expect(safeNextPath('/jobs/teacher-pune?apply=1#questions')).toBe('/jobs/teacher-pune?apply=1#questions')
  })

  it.each([
    ['nothing', undefined],
    ['an empty string', ''],
    ['a full address', 'https://evil.example/app'],
    ['a protocol-relative address', '//evil.example'],
    ['a backslash trick', '/\\evil.example'],
    ['a tab trick', '/\t/evil.example'],
    ['a script', 'javascript:alert(1)'],
    ['a relative path', 'app/profile'],
    ['the login page', '/login?next=/app'],
    ['a very long value', `/${'a'.repeat(2001)}`],
  ])('drops %s', (_, value) => {
    expect(safeNextPath(value)).toBeNull()
  })
})

describe('loginPath', () => {
  it('sends the current page along as the return link', () => {
    expect(loginPath({ pathname: '/app/profile', search: '?tab=cv', hash: '' })).toBe(
      '/login?next=%2Fapp%2Fprofile%3Ftab%3Dcv',
    )
  })
})
