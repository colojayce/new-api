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
  it('shows every described group above the models, not in the filters', async () => {
    renderModels()

    const notice = await screen.findByRole('note', { name: 'About the groups' })
    expect(within(notice).getByText('cached')).toBeVisible()
    expect(within(notice).getByText('Cheaper when cached')).toBeVisible()
    expect(
      within(screen.getByRole('complementary')).queryByText(
        'Cheaper when cached'
      )
    ).toBeNull()
  })

  it('shows only the chosen group, and nothing when it has no description', async () => {
    renderModels('/pricing?group=default')

    const panel = await screen.findByRole('complementary')
    expect(screen.queryByRole('note')).toBeNull()

    await userEvent.click(within(panel).getByRole('button', { name: /cached/ }))
    expect(await screen.findByRole('note')).toHaveTextContent(
      'Cheaper when cached'
    )
  })

  it('shows it once in the details, whichever tab is open', async () => {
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
