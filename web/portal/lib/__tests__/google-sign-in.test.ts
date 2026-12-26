import { beforeEach, describe, expect, it } from 'vitest'

import { markOAuthPopup } from '@/features/auth/lib/oauth-callback-mode'
import { rememberOAuthStart, wasOAuthStartedHere } from '~/lib/google-sign-in'

beforeEach(() => {
  sessionStorage.clear()
})

describe('wasOAuthStartedHere', () => {
  it('accepts the sign-in this tab started', () => {
    rememberOAuthStart('mine')

    expect(wasOAuthStartedHere('google', 'mine')).toBe(true)
  })

  it('refuses a link carrying a sign-in somebody else started', () => {
    expect(wasOAuthStartedHere('google', 'theirs')).toBe(false)

    rememberOAuthStart('mine')
    expect(wasOAuthStartedHere('google', 'theirs')).toBe(false)
  })

  it.each([undefined, '', 1])('refuses a callback with state %j', (state) => {
    expect(wasOAuthStartedHere('google', state)).toBe(false)
  })

  it('accepts the window opened to link an account, for that flow only', () => {
    markOAuthPopup(sessionStorage, 'google', 'linking', 'bind')

    expect(wasOAuthStartedHere('google', 'linking')).toBe(true)
    expect(wasOAuthStartedHere('google', 'theirs')).toBe(false)
  })
})
