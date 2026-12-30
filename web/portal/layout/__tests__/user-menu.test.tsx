import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'
import { UserMenu } from '~/layout/user-menu'

const initialState = useAuthStore.getState()

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

afterEach(() => {
  act(() => useAuthStore.setState(initialState, true))
})

const NAME = 'A very long display name that does not fit the sidebar'

function renderMenu() {
  useAuthStore.setState((state) => ({
    auth: {
      ...state.auth,
      user: {
        id: 1024,
        username: 'alice',
        display_name: NAME,
        role: ROLE.USER,
      },
    },
  }))
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <SidebarProvider>
          <UserMenu />
        </SidebarProvider>
      ),
    }),
    history: createMemoryHistory(),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
}

describe('UserMenu', () => {
  it('shows the user ID in full beside a long name', async () => {
    renderMenu()

    // The name gives way, never the number.
    const id = await screen.findByText('ID 1024')
    expect(id).toHaveClass('shrink-0')
    expect(screen.getByText(NAME)).toHaveClass('truncate')
  })

  it('copies the bare number without opening the menu', async () => {
    const user = userEvent.setup()
    renderMenu()

    await user.click(
      await screen.findByRole('button', { name: 'Copy User ID 1024' })
    )

    expect(await navigator.clipboard.readText()).toBe('1024')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('still opens the menu from the rest of the row', async () => {
    const user = userEvent.setup()
    renderMenu()

    await user.click(
      await screen.findByRole('button', { name: `${NAME} alice` })
    )

    expect(await screen.findByRole('menu')).toBeVisible()
  })
})
