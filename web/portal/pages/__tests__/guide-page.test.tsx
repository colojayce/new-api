import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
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

  it('recommends Magpie, then lists the protocol and URLs of each tool', async () => {
    renderGuide()

    expect(
      await screen.findByText(/recommend managing your tools with Magpie/)
    ).toBeVisible()
    for (const [name, protocol, baseUrl, address] of [
      ['Codex', 'OpenAI Responses', `${ORIGIN}/v1`, '/v1/responses'],
      ['Claude Code', 'Anthropic Messages', ORIGIN, '/v1/messages'],
      ['Other tools', 'OpenAI Chat', `${ORIGIN}/v1`, '/v1/chat/completions'],
    ]) {
      const heading = screen.getByRole('heading', { name })
      const row = within(heading.closest('li') as HTMLElement)
      expect(row.getByText(protocol)).toBeVisible()
      expect(await row.findByText(baseUrl)).toBeVisible()
      expect(row.getByText(ORIGIN + address)).toBeVisible()
    }
  })

  it('gives Magpie the address of every protocol after the #, and no key', async () => {
    renderGuide()

    const link = await screen.findByRole('link', { name: 'Add to Magpie' })
    await vi.waitFor(() =>
      expect(link.getAttribute('href')).toContain(encodeURIComponent(ORIGIN))
    )

    const [page, values] = (link.getAttribute('href') ?? '').split('#')
    expect(page).toBe('https://usemagpie.ai/import')
    const params = Object.fromEntries(new URLSearchParams(values))
    expect(params).toMatchObject({
      name: expect.stringMatching(/.+/),
      chat: `${ORIGIN}/v1`,
      responses: `${ORIGIN}/v1`,
      anthropic: ORIGIN,
    })
    expect(params).not.toHaveProperty('key')
  })
})
