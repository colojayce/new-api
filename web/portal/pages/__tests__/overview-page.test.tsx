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
import { OverviewPage } from '~/pages/overview'

vi.mock('@visactor/react-vchart', () => ({ VChart: () => null }))
vi.mock('@visactor/vchart', () => ({
  ThemeManager: { setCurrentTheme: () => undefined },
}))

const QUOTA_PER_USD = 500_000

function respondWith(data: {
  keyCount: number
  todayQuota: number
  todayRequests: number
  requestCount: number
}) {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    const path = url.split('?')[0]
    const payloads: Record<string, unknown> = {
      '/api/user/self': {
        quota: 10 * QUOTA_PER_USD,
        request_count: data.requestCount,
      },
      '/api/token/': { items: [], total: data.keyCount },
      // The aggregated table is written every few minutes and is still empty.
      '/api/data/self': [],
      '/api/log/self/stat': { quota: data.todayQuota, rpm: 0, tpm: 0 },
      '/api/log/self': { items: [], total: data.todayRequests },
    }
    if (!(path in payloads)) throw new Error(`Unexpected request: ${url}`)
    return { data: { success: true, data: payloads[path] } }
  })
}

function renderOverview() {
  const router = createRouter({
    routeTree: createRootRoute({ component: OverviewPage }),
    history: createMemoryHistory(),
  })
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {/* Registered router type belongs to the main entry. */}
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('OverviewPage', () => {
  it('shows calls made today before the aggregated statistics catch up', async () => {
    respondWith({
      keyCount: 1,
      todayQuota: QUOTA_PER_USD,
      todayRequests: 9,
      requestCount: 9,
    })
    renderOverview()

    expect(await screen.findByText('9')).toBeVisible()
    // Today and the 7-day total both include the live amount.
    expect(await screen.findAllByText('$1')).toHaveLength(2)
    expect(
      await screen.findByText(
        'Recent calls are being counted. The chart updates every few minutes.'
      )
    ).toBeVisible()
  })

  it('guides an account without keys to create one', async () => {
    respondWith({
      keyCount: 0,
      todayQuota: 0,
      todayRequests: 0,
      requestCount: 0,
    })
    renderOverview()

    expect(
      await screen.findByRole('heading', { name: 'Create your first API key' })
    ).toBeVisible()
    expect(
      await screen.findByText(
        'Your daily usage will be charted here after the first call.'
      )
    ).toBeVisible()
  })
})
