import { describe, expect, it } from 'vitest'

import {
  type CurrencyConfig,
  DEFAULT_CURRENCY_CONFIG,
} from '@/stores/system-config-store'
import { buildMagpieLink } from '~/pages/guide/magpie-link'

const SITE = {
  name: '公司 AI',
  apiUrl: 'https://api.example.com',
  siteUrl: 'https://portal.example.com',
  logo: '/logo.png',
  currency: DEFAULT_CURRENCY_CONFIG,
}

const read = (site: Partial<typeof SITE>) =>
  Object.fromEntries(
    new URLSearchParams(buildMagpieLink({ ...SITE, ...site }).split('#')[1])
  )

describe('buildMagpieLink', () => {
  it('shows the portal as a site: logo, home page and where keys are made', () => {
    expect(read({})).toEqual({
      name: '公司 AI',
      chat: 'https://api.example.com/v1',
      responses: 'https://api.example.com/v1',
      anthropic: 'https://api.example.com',
      balance: 'https://api.example.com/api/usage/token/',
      balance_path: '$ data.user_quota.total_available / 500000',
      website: 'https://portal.example.com',
      keys: 'https://portal.example.com/keys',
      icon: 'https://portal.example.com/logo.png',
    })
  })

  it('uses a logo the administrator hosts elsewhere', () => {
    const logo = 'https://cdn.example.com/brand.svg'
    expect(read({ logo }).icon).toBe(logo)
  })

  it.each(['data:image/png;base64,AAAA', 'http://cdn.example.com/a.png', ''])(
    'leaves out an icon Magpie would refuse: %j',
    (logo) => {
      expect(read({ logo })).not.toHaveProperty('icon')
    }
  )

  it('shows the balance in yuan when the portal does', () => {
    const currency: CurrencyConfig = {
      ...DEFAULT_CURRENCY_CONFIG,
      quotaDisplayType: 'CNY',
      usdExchangeRate: 6.7,
    }
    expect(read({ currency }).balance_path).toBe(
      '¥ data.user_quota.total_available / 500000 * 6.7'
    )
  })

  it.each(['TOKENS', 'CUSTOM'] as const)(
    'gives no balance in an amount Magpie cannot show: %s',
    (quotaDisplayType) => {
      const currency = { ...DEFAULT_CURRENCY_CONFIG, quotaDisplayType }
      expect(read({ currency })).not.toHaveProperty('balance')
    }
  )

  it('leaves out the site when the portal is not on https', () => {
    expect(
      Object.keys(
        read({
          siteUrl: 'http://10.0.0.8:28680',
          apiUrl: 'http://10.0.0.8:28680',
        })
      )
    ).toEqual(['name', 'chat', 'responses', 'anthropic'])
  })
})
