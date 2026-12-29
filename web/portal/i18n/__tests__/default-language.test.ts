import { beforeEach, describe, expect, it, vi } from 'vitest'

async function openFirstPage(browserLanguage: string): Promise<string | null> {
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(browserLanguage)
  await import('~/i18n/default-language')
  return localStorage.getItem('i18nextLng')
}

beforeEach(() => {
  localStorage.clear()
  vi.resetModules()
})

describe('default language', () => {
  it.each([
    ['zh-CN', 'zhCN'],
    ['zh', 'zhCN'],
    ['zh-TW', 'zhCN'],
    ['en-SG', 'en'],
    ['ja', 'en'],
  ])('opens a %s browser in %s', async (browserLanguage, expected) => {
    expect(await openFirstPage(browserLanguage)).toBe(expected)
  })

  it('keeps a language chosen before', async () => {
    localStorage.setItem('i18nextLng', 'zhCN')

    expect(await openFirstPage('en-US')).toBe('zhCN')
  })
})
