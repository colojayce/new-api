import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
  it('recommends Magpie for dsh and still gives the direct /v1 address', async () => {
    renderGuide()

    const command = await screen.findByText('npx @deepseek-ai/dsh web')
    const card = within(command.closest('[data-slot="card"]') as HTMLElement)
    expect(card.getByText(/recommend connecting it with Magpie/)).toBeVisible()
    expect(await card.findByText(`${ORIGIN}/v1`)).toBeVisible()
  })

  it('gives each protocol the base URL its clients expect', async () => {
    const user = userEvent.setup()
    renderGuide()

    for (const [name, baseUrl, address] of [
      ['OpenAI Chat', `${ORIGIN}/v1`, '/v1/chat/completions'],
      ['OpenAI Responses', `${ORIGIN}/v1`, '/v1/responses'],
      ['Anthropic', ORIGIN, '/v1/messages'],
    ]) {
      await user.click(await screen.findByRole('tab', { name }))

      const panel = within(screen.getByRole('tabpanel'))
      expect(await panel.findByText(baseUrl)).toBeVisible()
      expect(panel.getByText(ORIGIN + address)).toBeVisible()
    }
  })

  it('lets the protocol tabs slide sideways without a scrollbar', async () => {
    renderGuide()

    expect(await screen.findByRole('tablist')).toHaveClass(
      'no-scrollbar',
      'overflow-x-auto',
      'overflow-y-hidden'
    )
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
