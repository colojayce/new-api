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
  localStorage.clear()
  await i18n.changeLanguage('en')
})

function renderSignIn(status: Record<string, unknown> = {}) {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: { success: true, data: status },
  })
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
}

const GOOGLE = { id: 1, name: 'Google', slug: 'google', client_id: 'x' }

describe('SignInPage', () => {
  it('tells the keyboard to leave the username as typed', async () => {
    const user = userEvent.setup()
    renderSignIn()

    const username = await screen.findByLabelText('Username or Email')
    await user.type(username, 'alice')

    // A text field takes these from its form.
    const form = username.closest('form')
    expect(form).toHaveAttribute('autocapitalize', 'none')
    expect(form).toHaveAttribute('autocorrect', 'off')
    expect(form).toHaveAttribute('spellcheck', 'false')
    expect(username).toHaveValue('alice')
  })

  it('says an account is created when Google sign-up is open', async () => {
    renderSignIn({ register_enabled: true, custom_oauth_providers: [GOOGLE] })

    expect(
      await screen.findByRole('button', { name: 'Continue with Google' })
    ).toBeEnabled()
    expect(screen.getByText(/your account is created for you/)).toBeVisible()
  })

  it('sends newcomers to the administrator when sign-up is closed', async () => {
    renderSignIn({ register_enabled: false, custom_oauth_providers: [GOOGLE] })

    await screen.findByRole('button', { name: 'Continue with Google' })
    expect(
      screen.getByText('Accounts are created by your administrator.')
    ).toBeVisible()
  })

  it('leads to the sign-up page when passwords can be used for it', async () => {
    renderSignIn({ register_enabled: true, password_register_enabled: true })

    expect(
      await screen.findByRole('link', { name: 'Create account' })
    ).toHaveAttribute('href', '/sign-up')
    expect(
      screen.queryByText('Accounts are created by your administrator.')
    ).toBeNull()
  })
})
