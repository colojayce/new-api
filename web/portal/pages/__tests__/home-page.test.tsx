import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { act, render, screen, within } from '@testing-library/react'
import i18n from 'i18next'

import '~/i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'
import { HomePage } from '~/pages/home-page'

const initialState = useAuthStore.getState()

function renderHome(status: Record<string, unknown> = {}) {
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValue({ data: { success: true, data: status } })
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
  localStorage.clear()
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

  it('leads to the models and the docs from the top, without loading them', async () => {
    const get = renderHome()

    const header = await screen.findByRole('navigation', { name: 'Site' })
    expect(
      within(header)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')])
    ).toEqual([
      ['Home', '/'],
      ['Model Square', '/pricing'],
      ['Docs', '/guide'],
    ])
    expect(
      within(header).getByRole('link', { current: 'page' })
    ).toHaveTextContent('Home')
    expect(get.mock.calls.map(([url]) => url)).not.toContain('/api/pricing')
  })

  it.each([
    [true, true, true],
    [true, false, false],
    [false, true, false],
  ])(
    'offers an account when sign-up is %s and passwords are %s: %s',
    async (register_enabled, password_register_enabled, offered) => {
      const get = renderHome({ register_enabled, password_register_enabled })

      await screen.findByRole('link', { name: 'Sign in' })
      await act(async () => {
        await get.mock.results[0]?.value
      })
      const link = screen.queryByRole('link', { name: 'Create account' })
      expect(link !== null).toBe(offered)
    }
  )
})
