import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import '@/i18n/config'
import { api } from '@/lib/api'
import { PortalFooter } from '~/layout/portal-footer'

function renderFooter(
  sourceUrl?: string,
  status: Record<string, unknown> = {}
) {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: { success: true, data: status },
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PortalFooter sourceUrl={sourceUrl} />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  localStorage.clear()
})

describe('PortalFooter', () => {
  it('leads to the About page, where the required notices are', () => {
    renderFooter()

    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute(
      'href',
      '/about'
    )
  })

  it('links to the running source when a source URL is configured', () => {
    renderFooter('https://example.com/fork')

    expect(screen.getByRole('link', { name: /source/i })).toHaveAttribute(
      'href',
      'https://example.com/fork'
    )
  })

  it('omits the source link when no source URL is configured', () => {
    renderFooter('')

    expect(screen.queryByRole('link', { name: /source/i })).toBeNull()
  })

  it('links to the legal documents an administrator has published', async () => {
    renderFooter('', { user_agreement_enabled: true })

    expect(
      await screen.findByRole('link', { name: 'User Agreement' })
    ).toHaveAttribute('href', '/user-agreement')
    expect(screen.queryByRole('link', { name: 'Privacy Policy' })).toBeNull()
  })
})
