import { describe, expect, it } from 'vitest'

import { keepLocalChatApps } from '~/lib/status-policy'

describe('keepLocalChatApps', () => {
  it('drops presets that would send a key to a website', () => {
    expect(
      keepLocalChatApps([
        {
          'Lobe Chat': 'https://chat.example.com/?settings={"apiKey":"{key}"}',
        },
        { Plain: 'HTTP://chat.example.com/?key={key}' },
        { 'Cherry Studio': 'cherrystudio://providers/api-keys?data={x}' },
        { 'CC Switch': 'ccswitch' },
      ])
    ).toEqual([
      { 'Cherry Studio': 'cherrystudio://providers/api-keys?data={x}' },
      { 'CC Switch': 'ccswitch' },
    ])
  })

  it.each([undefined, 'not json', { a: 1 }, null])(
    'offers nothing when the setting is %j',
    (value) => {
      expect(keepLocalChatApps(value)).toEqual([])
    }
  )

  it('reads the setting when the server sends it as text', () => {
    expect(keepLocalChatApps('[{"CC Switch":"ccswitch"}]')).toEqual([
      { 'CC Switch': 'ccswitch' },
    ])
  })
})
