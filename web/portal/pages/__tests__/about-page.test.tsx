import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { PORTAL_NAV_GROUPS } from '~/layout/navigation'
import { AboutNotices } from '~/pages/about-page'

const ATTRIBUTION = 'Frontend design and development by New API contributors.'
const ORIGINAL_PROJECT = 'https://github.com/QuantumNous/new-api'

function renderNotices(sourceUrl?: string) {
  vi.spyOn(api, 'get').mockResolvedValue({ data: { success: true, data: {} } })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AboutNotices sourceUrl={sourceUrl} />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  localStorage.clear()
})

describe('About page', () => {
  it.each(['en', 'zhCN'])(
    'shows the notices the license requires, unchanged in %s',
    async (language) => {
      await i18n.changeLanguage(language)
      renderNotices()

      expect(screen.getByText(ATTRIBUTION)).toBeVisible()
      expect(
        screen.getByRole('link', { name: ORIGINAL_PROJECT })
      ).toHaveAttribute('href', ORIGINAL_PROJECT)
    }
  )

  it('is in the menu of every page', () => {
    const urls = PORTAL_NAV_GROUPS.flatMap((group) =>
      group.items.map((item) => item.url)
    )
    expect(urls).toContain('/about')
  })

  it('links to the running source once its address is set', () => {
    renderNotices('https://example.com/fork')

    expect(
      screen.getByRole('link', { name: 'https://example.com/fork' })
    ).toBeVisible()
  })
})
