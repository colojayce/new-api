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

import { SidebarProvider } from '@/components/ui/sidebar'
import { api } from '@/lib/api'
import { Topbar } from '~/layout/topbar'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('Topbar', () => {
  it('leads back to the overview, not out to the site home page', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { success: true, data: {} },
    })
    const router = createRouter({
      routeTree: createRootRoute({
        component: () => (
          <SidebarProvider>
            <Topbar />
          </SidebarProvider>
        ),
        notFoundComponent: () => null,
      }),
      history: createMemoryHistory({ initialEntries: ['/keys'] }),
    })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router as never} />
      </QueryClientProvider>
    )

    expect(
      await screen.findByRole('link', { name: 'Overview' })
    ).toHaveAttribute('href', '/dashboard/overview')
  })
})
