import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { ModelsPage } from '~/pages/models-page'

// The chart library does not load outside a browser; no chart is shown here.
vi.mock('@visactor/react-vchart', () => ({ VChart: () => null }))

const PRICING = {
  success: true,
  data: [
    {
      id: 1,
      model_name: 'chat-model',
      quota_type: 0,
      model_ratio: 1,
      completion_ratio: 1,
      model_price: 0,
      enable_groups: ['cached'],
      supported_endpoint_types: ['openai'],
    },
  ],
  vendors: [],
  group_ratio: { cached: 1 },
  usable_group: { cached: 'Cheaper when cached', default: 'User group' },
  supported_endpoint: {},
  auto_groups: [],
}

function renderModels(
  address = '/pricing',
  pricingFields: Record<string, unknown> = {}
) {
  const data = PRICING.data.map((model) => ({ ...model, ...pricingFields }))
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: url.startsWith('/api/pricing')
      ? { ...PRICING, data }
      : { success: true, data: {} },
  }))
  const root = createRootRoute()
  const pricing = createRoute({
    getParentRoute: () => root,
    path: '/pricing/',
    component: ModelsPage,
  })
  const router = createRouter({
    routeTree: root.addChildren([pricing]),
    history: createMemoryHistory({ initialEntries: [address] }),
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

describe('ModelsPage filters', () => {
  it('leaves out choices no model matches', async () => {
    renderModels()

    const panel = await screen.findByRole('complementary')
    expect(within(panel).getByRole('button', { name: /^Chat/ })).toBeVisible()
    expect(within(panel).getByRole('button', { name: /cached/ })).toBeVisible()
    for (const empty of [/Gemini/, /Rerank/, /Per Request|Per-request/i]) {
      expect(within(panel).queryByRole('button', { name: empty })).toBeNull()
    }
    expect(within(panel).queryByRole('button', { name: 'default' })).toBeNull()
  })

  it('leaves them out of the drawer on narrow screens too', async () => {
    const user = userEvent.setup()
    renderModels()

    await screen.findByRole('complementary')
    await user.click(screen.getByRole('button', { name: 'Filter' }))

    const drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByRole('button', { name: /^Chat/ })).toBeVisible()
    expect(within(drawer).queryByRole('button', { name: /Gemini/ })).toBeNull()
  })

  it('keeps an empty choice that is in use, so it can be seen and undone', async () => {
    renderModels('/pricing?endpointType=gemini&group=default')

    const panel = await screen.findByRole('complementary')
    expect(
      within(panel).getByRole('button', { name: /Gemini/ })
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(panel).getByRole('button', { name: 'default' })
    ).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('ModelsPage group descriptions', () => {
  it.each([
    { pricing: 'one price', fields: {} },
    {
      pricing: 'prices by time of day',
      fields: {
        billing_mode: 'tiered_expr',
        billing_expr:
          'hour("UTC") < 14 ? tier("peak", p * 2 + c * 8) : tier("off_peak", p * 1 + c * 4)',
      },
    },
  ])('shows them in the details of a model with $pricing', async (example) => {
    const user = userEvent.setup()
    renderModels('/pricing', example.fields)

    await user.click(await screen.findByRole('button', { name: 'chat-model' }))

    const details = await screen.findByRole('dialog')
    expect(
      await within(details).findByText('Cheaper when cached')
    ).toBeVisible()
  })

  it('shows the one of the group chosen as a filter', async () => {
    const user = userEvent.setup()
    renderModels()

    const panel = await screen.findByRole('complementary')
    expect(within(panel).queryByText('Cheaper when cached')).toBeNull()
    await user.click(within(panel).getByRole('button', { name: /cached/ }))

    expect(await screen.findByText('Cheaper when cached')).toBeVisible()
  })

  it('shows nothing for a group without a description of its own', async () => {
    renderModels('/pricing?group=default')

    const panel = await screen.findByRole('complementary')
    expect(within(panel).getByRole('button', { name: 'default' })).toBeVisible()
    expect(within(panel).queryByText('User group')).toBeNull()
  })
})
