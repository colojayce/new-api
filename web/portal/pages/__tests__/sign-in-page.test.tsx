import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { SignInPage } from '~/pages/sign-in-page'

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('SignInPage', () => {
  it('tells the keyboard to leave the username as typed', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { success: true, data: {} },
    })
    const user = userEvent.setup()
    const root = createRootRoute()
    const auth = createRoute({ getParentRoute: () => root, id: '(auth)' })
    const signIn = createRoute({
      getParentRoute: () => auth,
      path: '/sign-in',
      component: SignInPage,
    })
    const router = createRouter({
      routeTree: root.addChildren([auth.addChildren([signIn])]),
      history: createMemoryHistory({ initialEntries: ['/sign-in'] }),
    })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router as never} />
      </QueryClientProvider>
    )

    const username = await screen.findByLabelText('Username or Email')
    await user.type(username, 'alice')

    // A text field takes these from its form.
    const form = username.closest('form')
    expect(form).toHaveAttribute('autocapitalize', 'none')
    expect(form).toHaveAttribute('autocorrect', 'off')
    expect(form).toHaveAttribute('spellcheck', 'false')
    expect(username).toHaveValue('alice')
  })
})
