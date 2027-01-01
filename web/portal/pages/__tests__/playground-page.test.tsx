import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { PlaygroundPage } from '~/pages/playground-page'

// The chart library does not load outside a browser; no chart is shown here.
vi.mock('@visactor/react-vchart', () => ({ VChart: () => null }))

function openPlayground(pricing: unknown, models: Record<string, string[]>) {
  vi.spyOn(api, 'get').mockImplementation(
    async (url: string, config?: unknown) => {
      const group = (config as { params?: { group?: string } })?.params?.group
      if (url.startsWith('/api/pricing')) return { data: pricing }
      if (url === '/api/user/models') {
        return { data: { success: true, data: models[group ?? ''] } }
      }
      if (url === '/api/user/self/groups') {
        return {
          data: {
            success: true,
            data: {
              cached: { desc: 'Cheaper when cached', ratio: 0.3 },
              default: { desc: 'Standard', ratio: 1 },
            },
          },
        }
      }
      return { data: { success: true, data: {} } }
    }
  )
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <PlaygroundPage />
    </QueryClientProvider>
  )
}

function pricingFor(...groups: string[][]) {
  return {
    success: true,
    data: groups.map((enable_groups, id) => ({
      id,
      model_name: `model-${id}`,
      enable_groups,
    })),
    vendors: [],
  }
}

beforeEach(() => {
  localStorage.clear()
})

describe('Playground of the portal', () => {
  it('starts in a group that has models when the default one has none', async () => {
    openPlayground(pricingFor(['cached']), {
      default: [],
      cached: ['cached-model'],
    })

    expect(await screen.findAllByText('cached-model')).not.toHaveLength(0)
  })

  it.each([
    ['the default group has a model', pricingFor(['cached'], ['default'])],
    ['a model is in every group', pricingFor(['all'])],
    ['the models could not be loaded', { success: false, message: 'down' }],
  ])('stays in the default group when %s', async (_case, pricing) => {
    openPlayground(pricing, {
      default: ['default-model'],
      cached: ['cached-model'],
    })

    expect(await screen.findAllByText('default-model')).not.toHaveLength(0)
    expect(screen.queryByText('cached-model')).not.toBeInTheDocument()
  })
})
