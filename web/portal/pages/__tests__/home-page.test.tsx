import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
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
import { HomePage } from '~/pages/home-page'

// The chart library does not load outside a browser; no chart is shown here.
vi.mock('@visactor/react-vchart', () => ({ VChart: () => null }))

const initialState = useAuthStore.getState()

const PRICING = {
  success: true,
  data: Array.from({ length: 13 }, (_, index) => ({
    id: index + 1,
    model_name: `model-${String(index + 1).padStart(2, '0')}`,
    quota_type: 0,
    model_ratio: 1,
    completion_ratio: 1,
    model_price: 0,
    enable_groups: ['standard'],
    supported_endpoint_types: ['openai'],
  })),
  vendors: [],
  group_ratio: { standard: 1 },
  usable_group: { standard: 'Everyday use' },
  supported_endpoint: {},
  auto_groups: [],
}

function renderHome(
  status: Record<string, unknown> = {},
  pricing: Record<string, unknown> = PRICING
) {
  const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: url.startsWith('/api/pricing')
      ? pricing
      : { success: true, data: url === '/api/status' ? status : {} },
  }))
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

const askedForModels = (get: ReturnType<typeof renderHome>) =>
  get.mock.calls.some(([url]) => url.startsWith('/api/pricing'))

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

  it('shows visitors the first models and the way to all of them', async () => {
    renderHome()

    const section = await screen.findByRole('region', { name: 'Model Square' })
    expect(
      await within(section).findByRole('button', { name: 'model-01' })
    ).toBeVisible()
    expect(within(section).getAllByRole('heading', { level: 3 })).toHaveLength(
      12
    )
    expect(
      within(section).getByRole('link', { name: 'View all models' })
    ).toHaveAttribute('href', '/pricing')
  })

  it('opens the details of a model in place', { timeout: 15_000 }, async () => {
    const user = userEvent.setup()
    renderHome()

    await user.click(await screen.findByRole('button', { name: 'model-01' }))

    // Loaded on the first click.
    const details = await screen.findByRole('dialog', {}, { timeout: 10_000 })
    expect(within(details).getByRole('note')).toHaveTextContent('Everyday use')
  })

  it.each([
    ['needs an account', { enabled: true, requireAuth: true }],
    ['is switched off', { enabled: false, requireAuth: false }],
  ])('never asks for models when the square %s', async (_, pricing) => {
    // A refused request would send the visitor to the sign-in page.
    localStorage.setItem('status', JSON.stringify({}))
    const get = renderHome({
      system_name: 'Portal',
      HeaderNavModules: JSON.stringify({ pricing }),
    })

    await screen.findByRole('link', { name: 'Sign in' })
    await vi.waitFor(() =>
      expect(get.mock.calls.some(([url]) => url === '/api/status')).toBe(true)
    )
    await act(async () => {})
    expect(screen.queryByRole('region', { name: 'Model Square' })).toBeNull()
    expect(askedForModels(get)).toBe(false)
  })

  it('leaves the section out when no group is open to everyone', async () => {
    const get = renderHome({}, { ...PRICING, data: [], usable_group: {} })

    await vi.waitFor(() => expect(askedForModels(get)).toBe(true))
    await vi.waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Model Square' })).toBeNull()
    )
  })

  it.each([
    [true, true, true],
    [true, false, false],
    [false, true, false],
  ])(
    'offers an account when sign-up is %s and passwords are %s: %s',
    async (register_enabled, password_register_enabled, offered) => {
      renderHome({ register_enabled, password_register_enabled })

      await screen.findByRole('region', { name: 'Model Square' })
      const link = screen.queryByRole('link', { name: 'Create account' })
      expect(link !== null).toBe(offered)
    }
  )
})
