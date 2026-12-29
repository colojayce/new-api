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

import { UsageLogsProvider } from '@/features/usage-logs/components/usage-logs-provider'
import { usageLogSchema } from '@/features/usage-logs/data/schema'
import { api } from '@/lib/api'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'
import { OwnLogsOnly } from '~/pages/usage-logs-page'
import { CallLogTable } from '~/pages/usage-logs/call-log-table'

const NOON = Math.floor(new Date(2026, 4, 20, 12).getTime() / 1000)
const DAY = 86_400
const USER = {
  id: 1,
  username: 'u',
  role: ROLE.SUPER_ADMIN,
  group: 'default',
}
const base = { user_id: 1, content: '', token_id: 3, group: 'team' }
const LOGS = [
  {
    ...base,
    id: 4,
    type: 2,
    created_at: NOON,
    model_name: 'chat-large',
    token_name: 'laptop',
    prompt_tokens: 1200,
    completion_tokens: 800,
    use_time: 3,
  },
  {
    ...base,
    id: 3,
    type: 5,
    created_at: NOON - 60,
    model_name: 'chat-small',
    token_name: 'laptop',
    content: 'upstream timed out',
  },
  {
    ...base,
    id: 2,
    type: 1,
    created_at: NOON - DAY,
    content: 'Balance raised by $10',
  },
].map((log) => usageLogSchema.parse(log))

function renderTable() {
  const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: {
      success: true,
      data: url.startsWith('/api/log/self?')
        ? { items: LOGS, total: LOGS.length }
        : {},
    },
  }))
  const root = createRootRoute()
  const authenticated = createRoute({
    getParentRoute: () => root,
    id: '_authenticated',
  })
  const logs = createRoute({
    getParentRoute: () => authenticated,
    path: '/usage-logs/$section',
    component: () => (
      <UsageLogsProvider>
        <OwnLogsOnly>
          <CallLogTable />
        </OwnLogsOnly>
      </UsageLogsProvider>
    ),
  })
  const router = createRouter({
    routeTree: root.addChildren([authenticated.addChildren([logs])]),
    history: createMemoryHistory({ initialEntries: ['/usage-logs/common'] }),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
  return get
}

const rowOf = (text: string | RegExp) =>
  screen.getByText(text).closest('tr') as HTMLElement

beforeEach(async () => {
  await i18n.changeLanguage('en')
  useAuthStore.setState((state) => ({
    auth: {
      ...state.auth,
      user: USER,
    },
  }))
})

afterEach(() => vi.restoreAllMocks())

describe('CallLogTable', () => {
  it('asks only for the signed-in person, even for an administrator', async () => {
    const get = renderTable()
    await screen.findByText('chat-large')

    const urls = get.mock.calls.map(([url]) => String(url))
    expect(urls.some((url) => url.startsWith('/api/log/self?'))).toBe(true)
    expect(urls.filter((url) => /^\/api\/log\/(\?|stat)/.test(url))).toEqual([])
  })

  it('opens each day with its date', async () => {
    renderTable()

    expect(await screen.findByText(/May 20/)).toBeVisible()
    expect(screen.getAllByText(/May (19|20)/)).toHaveLength(2)
  })

  it('shows why a call failed and what a balance change was', async () => {
    renderTable()
    await screen.findByText('chat-small')

    expect(
      within(rowOf('chat-small')).getByText(/upstream timed out/)
    ).toBeVisible()
    expect(screen.getByText('Balance raised by $10')).toBeVisible()
  })

  it('puts the group beside the model, except your own', async () => {
    useAuthStore.setState((state) => ({
      auth: { ...state.auth, user: { ...USER, group: 'team' } },
    }))
    renderTable()
    await screen.findByText('chat-large')
    expect(screen.queryByText('team')).toBeNull()

    act(() =>
      useAuthStore.setState((state) => ({
        auth: {
          ...state.auth,
          user: USER,
        },
      }))
    )

    expect(within(rowOf('chat-large')).getByText('team')).toBeVisible()
    expect(within(rowOf('chat-small')).getByText('team')).toBeVisible()
  })

  it.each([
    ['its own column on wide screens', true],
    ['the call on narrow ones', false],
  ])('shows the key once, in %s', async (_place, wide) => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: wide,
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList
    )
    renderTable()
    await screen.findByText('chat-large')

    expect(within(rowOf('chat-large')).getAllByText('laptop')).toHaveLength(1)
    expect(
      screen.queryAllByRole('columnheader', { name: 'API Key' })
    ).toHaveLength(wide ? 1 : 0)
  })

  it('masks the key and group when sensitive values are hidden', async () => {
    const user = userEvent.setup()
    renderTable()
    await screen.findByText('chat-large')
    expect(within(rowOf('chat-large')).getByText('laptop')).toBeVisible()
    expect(within(rowOf('chat-large')).getByText('team')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Hide' }))

    expect(screen.queryByText(/laptop/)).toBeNull()
    expect(screen.queryByText(/team/)).toBeNull()
    expect(
      document.querySelector('[title*="team"], [title*="laptop"]')
    ).toBeNull()
  })

  it('opens the details with a click on the row', async () => {
    const user = userEvent.setup()
    renderTable()

    await user.click(await screen.findByText('chat-large'))

    expect(await screen.findByRole('dialog')).toBeVisible()
  })

  it('opens the details with the keyboard', async () => {
    const user = userEvent.setup()
    renderTable()
    await screen.findByText('chat-large')

    within(rowOf('chat-large'))
      .getByRole('button', { name: 'View details' })
      .focus()
    await user.keyboard('{Enter}')

    expect(await screen.findByRole('dialog')).toBeVisible()
  })
})
