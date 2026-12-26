import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { act, render, screen } from '@testing-library/react'
import i18n from 'i18next'

import '~/i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'
import { HomePage } from '~/pages/home-page'

const initialState = useAuthStore.getState()

function renderHome() {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValue({ data: { success: true, data: {} } })
  const router = createRouter({
    routeTree: createRootRoute({ component: HomePage }),
    history: createMemoryHistory(),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      {/* Registered router type belongs to the main entry. */}
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
  return get
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

afterEach(() => {
  act(() => useAuthStore.setState(initialState, true))
})

describe('HomePage', () => {
  it('keeps the API address from visitors who are not signed in', async () => {
    renderHome()

    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeVisible()
    expect(screen.queryByText(`${window.location.origin}/v1`)).toBeNull()
    expect(screen.queryByRole('link', { name: 'About' })).toBeNull()
  })

  it('shows the API address and the way to the console once signed in', async () => {
    useAuthStore.setState((state) => ({
      auth: {
        ...state.auth,
        user: { id: 1, username: 'alice', role: ROLE.USER },
      },
    }))
    renderHome()

    expect(
      await screen.findByText(`${window.location.origin}/v1`)
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Console' })).toHaveAttribute(
      'href',
      '/dashboard/overview'
    )
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
  })

  it('never asks for models, so none are named on a public page', async () => {
    const get = renderHome()

    expect(await screen.findByRole('link', { name: /Models/ })).toHaveAttribute(
      'href',
      '/pricing'
    )
    expect(get).not.toHaveBeenCalledWith('/api/pricing')
  })
})
