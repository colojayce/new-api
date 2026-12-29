import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'
import { OpenLayout } from '~/layout/open-layout'
import { GuidePage } from '~/pages/guide'

const initialState = useAuthStore.getState()

function renderGuide(status: Record<string, unknown> = {}) {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: { success: true, data: status },
  })
  const root = createRootRoute()
  const guide = createRoute({
    getParentRoute: () => root,
    path: '/guide/',
    component: () => (
      <OpenLayout>
        <GuidePage />
      </OpenLayout>
    ),
  })
  const router = createRouter({
    routeTree: root.addChildren([guide]),
    history: createMemoryHistory({ initialEntries: ['/guide'] }),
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

afterEach(() => {
  act(() => useAuthStore.setState(initialState, true))
})

describe('OpenLayout', () => {
  it('marks the open page for visitors and offers to sign in', async () => {
    renderGuide()

    const pages = await screen.findByRole('navigation', { name: 'Site' })
    expect(within(pages).getByRole('link', { name: 'Docs' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    expect(
      within(pages).getByRole('link', { name: 'Model Square' })
    ).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeVisible()
  })

  it('shows the same page inside the console once signed in', async () => {
    useAuthStore.setState((state) => ({
      auth: {
        ...state.auth,
        user: { id: 1, username: 'alice', role: ROLE.USER },
      },
    }))
    renderGuide()

    expect(
      await screen.findByRole('heading', { name: 'Integration guide' })
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'API Keys' })).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
  })

  it('switches between Chinese and English, the languages with portal copy', async () => {
    const user = userEvent.setup()
    renderGuide()

    await user.click(
      await screen.findByRole('button', { name: 'Change language' })
    )
    const options = await screen.findAllByRole('menuitem')
    expect(options.map((option) => option.textContent)).toEqual([
      '简体中文',
      'English',
    ])

    await user.click(options[0])
    await vi.waitFor(() =>
      expect(document.documentElement).toHaveAttribute('lang', 'zh-CN')
    )
  })
})
