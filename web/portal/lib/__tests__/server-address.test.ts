import { describe, expect, it } from 'vitest'

import { resolveServerAddress } from '~/lib/server-address'

const ORIGIN = 'https://portal.example.com'

describe('resolveServerAddress', () => {
  it.each([
    'http://localhost:3000',
    'http://127.0.0.1:3000/',
    'http://[::1]:3000',
    '',
    '   ',
    undefined,
    'not a url',
  ])('uses the address in the browser when the setting is %j', (value) => {
    expect(resolveServerAddress(value, ORIGIN)).toBe(ORIGIN)
  })

  it('keeps an address the administrator configured', () => {
    expect(resolveServerAddress('https://api.example.com/', ORIGIN)).toBe(
      'https://api.example.com'
    )
  })

  it.each(['https://portal.example.com', 'http://localhost:3000', undefined])(
    'prefers a separate API address when the setting is %j',
    (value) => {
      expect(
        resolveServerAddress(value, ORIGIN, 'https://api.example.com')
      ).toBe('https://api.example.com')
    }
  )
})
