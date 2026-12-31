import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { api } from '@/lib/api'
import { installInviteCode, setInviteCode } from '~/lib/invite-code'

const sent: { url?: string; code: unknown; data: unknown }[] = []

beforeAll(() => {
  installInviteCode()
  api.defaults.adapter = async (config) => {
    sent.push({
      url: config.url,
      code: config.headers.get('X-Invite-Code'),
      data: config.data && JSON.parse(config.data as string),
    })
    return { data: {}, status: 200, statusText: '', headers: {}, config }
  }
})

afterEach(() => {
  sent.length = 0
  setInviteCode('')
})

describe('installInviteCode', () => {
  it('sends the code with the two sign-up requests and no other', async () => {
    setInviteCode(' ABC-DEF ')

    await api.get('/api/verification', { params: { email: 'a@example.com' } })
    await api.post('/api/user/register', { username: 'bob' })
    await api.get('/api/status')

    expect(sent).toEqual([
      { url: '/api/verification', code: 'ABC-DEF', data: undefined },
      {
        url: '/api/user/register',
        code: undefined,
        data: { username: 'bob', invite_code: 'ABC-DEF' },
      },
      { url: '/api/status', code: undefined, data: undefined },
    ])
  })

  it('names the inviter when signing in with Google, but not when binding it', async () => {
    setInviteCode('Ab3d')

    await api.post('/api/oauth/state', { provider: 'google', intent: 'login' })
    await api.post('/api/oauth/state', { provider: 'google', intent: 'bind' })
    setInviteCode('x'.repeat(33))
    await api.post('/api/oauth/state', { provider: 'google', intent: 'login' })

    expect(sent.map((one) => (one.data as { aff?: string }).aff)).toEqual([
      'Ab3d',
      undefined,
      undefined,
    ])
  })

  it('adds nothing without a code', async () => {
    await api.post('/api/user/register', { username: 'bob' })

    expect(sent[0].data).toEqual({ username: 'bob' })
  })
})
