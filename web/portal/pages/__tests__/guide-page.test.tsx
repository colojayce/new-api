import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { GuidePage } from '~/pages/guide'

const ORIGIN = 'https://ai.example.com'

function renderGuide() {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: { success: true, data: { server_address: ORIGIN } },
  })
  const router = createRouter({
    routeTree: createRootRoute({ component: GuidePage }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
}

beforeEach(async () => {
  localStorage.clear()
  await i18n.changeLanguage('en')
})

describe('GuidePage', () => {
  it('walks through installing Magpie, then importing the settings', async () => {
    renderGuide()

    const steps = await screen.findAllByRole('heading', { level: 3 })
    expect(steps.map((step) => step.textContent)).toEqual([
      'Install Magpie',
      'Import the settings into Magpie',
      'Choose a model for your agent',
    ])
    expect(
      screen.getByRole('link', { name: 'Download Magpie' })
    ).toHaveAttribute('href', 'https://usemagpie.ai/')
  })

  it('gives Magpie both addresses after the #, and no key', async () => {
    renderGuide()

    const link = await screen.findByRole('link', { name: 'Add to Magpie' })
    await vi.waitFor(() =>
      expect(link.getAttribute('href')).toContain(encodeURIComponent(ORIGIN))
    )

    const [page, values] = (link.getAttribute('href') ?? '').split('#')
    expect(page).toBe('https://usemagpie.ai/import')
    expect(Object.fromEntries(new URLSearchParams(values))).toEqual({
      name: expect.stringMatching(/.+/),
      chat: `${ORIGIN}/v1`,
      anthropic: ORIGIN,
    })
  })
})
