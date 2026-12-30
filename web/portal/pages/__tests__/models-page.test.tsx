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
    {
      id: 2,
      model_name: 'shared-model',
      quota_type: 0,
      model_ratio: 1,
      completion_ratio: 1,
      model_price: 0,
      enable_groups: ['cached', 'welfare'],
      supported_endpoint_types: ['openai'],
    },
  ],
  vendors: [],
  group_ratio: { cached: 1, welfare: 1 },
  usable_group: {
    cached: 'Cheaper when cached',
    welfare: 'Free for new users',
    default: 'User group',
  },
  supported_endpoint: {},
  auto_groups: [],
}

function renderModels(address = '/pricing') {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: url.startsWith('/api/pricing')
      ? PRICING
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

describe('ModelsPage group notice', () => {
  it('shows a description only while its group is chosen', async () => {
    const user = userEvent.setup()
    renderModels()

    const panel = await screen.findByRole('complementary')
    expect(screen.queryByRole('note')).toBeNull()

    await user.click(within(panel).getByRole('button', { name: /cached/ }))
    expect(
      await screen.findByRole('note', { name: 'About the groups' })
    ).toHaveTextContent('Cheaper when cached')

    await user.click(within(panel).getByRole('button', { name: 'All Groups' }))
    await vi.waitFor(() => expect(screen.queryByRole('note')).toBeNull())
  })

  it('shows nothing for a chosen group without a description', async () => {
    renderModels('/pricing?group=default')

    await screen.findByRole('complementary')
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('shows only the chosen group in the details of a model in several', async () => {
    const user = userEvent.setup()
    renderModels('/pricing?group=welfare')

    await user.click(
      await screen.findByRole('button', { name: 'shared-model' })
    )

    const note = within(await screen.findByRole('dialog')).getByRole('note')
    expect(note).toHaveTextContent('Free for new users')
    expect(note).not.toHaveTextContent('Cheaper when cached')
  })

  it('shows none in those details while all groups are listed', async () => {
    const user = userEvent.setup()
    renderModels()

    await user.click(
      await screen.findByRole('button', { name: 'shared-model' })
    )

    const details = await screen.findByRole('dialog')
    expect(within(details).queryByRole('note')).toBeNull()
  })

  it('shows the only group of a model once, whichever tab is open', async () => {
    const user = userEvent.setup()
    renderModels()

    await user.click(await screen.findByRole('button', { name: 'chat-model' }))

    const details = await screen.findByRole('dialog')
    expect(
      await within(details).findAllByText('Cheaper when cached')
    ).toHaveLength(1)
    await user.click(within(details).getByRole('tab', { name: 'API' }))
    expect(within(details).getByRole('note')).toBeVisible()
  })
})

describe('ModelsPage endpoints', () => {
  it('leaves them out of the table and of the details', async () => {
    const user = userEvent.setup()
    renderModels('/pricing?view=table')

    const table = await screen.findByRole('table')
    expect(
      within(table).getByRole('columnheader', { name: 'Groups' })
    ).toBeVisible()
    expect(
      within(table).queryByRole('columnheader', { name: 'Endpoints' })
    ).toBeNull()

    await user.click(await within(table).findByText('shared-model'))
    const details = within(await screen.findByRole('dialog'))
    expect(details.getByText('Pricing by Group')).toBeVisible()
    expect(details.queryByText('Endpoints')).toBeNull()
  })
})

describe('ModelsPage group prices', () => {
  const TIERED = {
    billing_mode: 'tiered_expr',
    billing_expr: 'tier("base", p * 2 + c * 8)',
  }

  /** The prices and ratios that are marked in the details of the shared model. */
  async function highlightedIn(address: string, billing = {}) {
    const user = userEvent.setup()
    renderModels(address)
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
      data: url.startsWith('/api/pricing')
        ? {
            ...PRICING,
            data: PRICING.data.map((model) => ({ ...model, ...billing })),
            group_ratio: { cached: 3, welfare: 5 },
          }
        : { success: true, data: {} },
    }))
    await user.click(
      await screen.findByRole('button', { name: 'shared-model' })
    )
    const details = await screen.findByRole('dialog')
    // Both groups are listed, whichever is chosen.
    expect(within(details).getByText('3x')).toBeVisible()
    expect(within(details).getByText('5x')).toBeVisible()
    return [...details.querySelectorAll('.text-ring.rounded-4xl')].map(
      (element) => element.textContent
    )
  }

  it('marks the ratio and prices of the chosen group alone', async () => {
    expect(await highlightedIn('/pricing?group=welfare')).toEqual([
      '5x',
      '$10',
      '$10',
    ])
  })

  it('does so for a price with tiers, which has a table for each group', async () => {
    expect(await highlightedIn('/pricing?group=welfare', TIERED)).toEqual([
      '5x',
      '$10',
      '$40',
    ])
  })

  it('marks nothing while all groups are listed', async () => {
    expect(await highlightedIn('/pricing')).toEqual([])
  })
})

describe('ModelsPage availability', () => {
  const RATES: Record<string, number> = { cached: 99, welfare: 50 }

  async function listSharedModel(address: string) {
    const user = userEvent.setup()
    renderModels(address)
    // As the server answers: one group when asked for it, else all merged.
    vi.spyOn(api, 'get').mockImplementation(async (url: string, config) => {
      if (url.startsWith('/api/pricing')) return { data: PRICING }
      if (url !== '/api/perf-metrics') {
        return { data: { success: true, data: {} } }
      }
      const asked = (config?.params as { group?: string })?.group
      const figures = (rate: number) => ({
        avg_latency_ms: 1000,
        avg_ttft_ms: 500,
        avg_tps: 20,
        success_rate: rate,
      })
      const groups = Object.keys(RATES)
        .filter((group) => !asked || group === asked)
        .map((group) => ({ group, ...figures(RATES[group]), series: [] }))
      const summary = figures(asked ? RATES[asked] : 77)
      const data = { summary, series: [], groups, window_end: 1_800_000_000 }
      return { data: { success: true, data } }
    })
    const opener = await screen.findByRole('button', { name: 'shared-model' })
    return { user, opener }
  }

  async function openSharedModel(address: string) {
    const { user, opener } = await listSharedModel(address)
    await user.click(opener)
    return { user, details: within(await screen.findByRole('dialog')) }
  }

  it('shows only the hours of the chosen group on the tile', async () => {
    await listSharedModel('/pricing?group=welfare')

    const strips = await screen.findAllByRole('img', { name: /^Availability/ })
    expect(strips.map((strip) => strip.getAttribute('aria-label'))).toEqual([
      'Availability (last 24h): 50.00%',
    ])
  })

  it('names the most available group on the tile while all are listed', async () => {
    const { opener } = await listSharedModel('/pricing')

    const tile = within(opener.closest('[data-slot="card"]') as HTMLElement)
    const strips = await tile.findAllByRole('img', { name: /^Availability/ })
    expect(strips).toHaveLength(1)
    expect(strips[0]).toHaveAccessibleName('Availability (last 24h): 99.00%')
    expect(tile.getByText(/· cached$/)).toBeVisible()
  })

  it('gives the figures of the chosen group alone', async () => {
    const { user, details } = await openSharedModel('/pricing?group=welfare')

    expect(await details.findByText(/^50(\.0+)?%$/)).toBeVisible()
    await user.click(details.getByRole('tab', { name: 'Performance' }))
    expect(details.queryByText(/^(99|77)(\.0+)?%$/)).toBeNull()
  })

  it('keeps the groups apart while all are listed, never merged', async () => {
    const { user, details } = await openSharedModel('/pricing')

    expect(await details.findByText(/^99(\.0+)?%$/)).toBeVisible()
    expect(details.getByText(/^50(\.0+)?%$/)).toBeVisible()
    expect(details.queryByText(/^77(\.0+)?%$/)).toBeNull()
    await user.click(details.getByRole('tab', { name: 'Performance' }))
    expect(details.queryByText(/^77(\.0+)?%$/)).toBeNull()
  })
})
