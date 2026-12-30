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

describe('UserMenu', () => {
  it('shows the user ID in full beside a long name', async () => {
    const name = 'A very long display name that does not fit the sidebar'
    useAuthStore.setState((state) => ({
      auth: {
        ...state.auth,
        user: {
          id: 1024,
          username: 'alice',
          display_name: name,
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

    // The name gives way, never the number.
    expect(await screen.findByTitle('User ID')).toHaveTextContent('ID 1024')
    expect(screen.getByTitle('User ID')).toHaveClass('shrink-0')
    expect(screen.getByText(name)).toHaveClass('truncate')
  })
})
