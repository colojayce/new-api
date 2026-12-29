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
import { SignUpPage } from '~/pages/sign-up-page'

const OPEN = {
  register_enabled: true,
  password_register_enabled: true,
  email_verification: true,
}

function renderSignUp(status: Record<string, unknown>) {
  const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: { success: true, data: url === '/api/status' ? status : null },
  }))
  const root = createRootRoute()
  const signUp = createRoute({
    getParentRoute: () => root,
    path: '/sign-up',
    component: SignUpPage,
  })
  const signIn = createRoute({
    getParentRoute: () => root,
    path: '/sign-in',
    component: () => <h1>Sign-in page</h1>,
  })
  const router = createRouter({
    routeTree: root.addChildren([signUp, signIn]),
    history: createMemoryHistory({ initialEntries: ['/sign-up'] }),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
  return get
}

beforeEach(async () => {
  localStorage.clear()
  await i18n.changeLanguage('en')
})

describe('SignUpPage', () => {
  it('creates the account with the emailed code, then goes to sign-in', async () => {
    const user = userEvent.setup()
    const get = renderSignUp(OPEN)
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { success: true } })

    await user.type(
      await screen.findByPlaceholderText('name@example.com'),
      'bob@example.com'
    )
    await user.click(screen.getByRole('button', { name: 'Send code' }))
    await vi.waitFor(() =>
      expect(get).toHaveBeenCalledWith(
        '/api/verification',
        expect.objectContaining({
          params: expect.objectContaining({ email: 'bob@example.com' }),
        })
      )
    )

    await user.type(screen.getByLabelText('Username'), 'bob')
    await user.type(screen.getByLabelText('Password'), 'a long passphrase')
    await user.type(
      screen.getByLabelText('Confirm password'),
      'a long passphrase'
    )
    await user.type(screen.getByPlaceholderText('Verification code'), 'a1b2c3')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(
      await screen.findByRole('heading', { name: 'Sign-in page' })
    ).toBeVisible()
    expect(post).toHaveBeenCalledWith(
      '/api/user/register',
      expect.objectContaining({
        username: 'bob',
        email: 'bob@example.com',
        verification_code: 'a1b2c3',
      }),
      expect.anything()
    )
  })

  it('offers no form while sign-up is closed', async () => {
    renderSignUp({ ...OPEN, register_enabled: false })

    expect(
      await screen.findByText(
        'New user registration has been disabled by administrator'
      )
    ).toBeVisible()
    expect(screen.queryByLabelText('Username')).toBeNull()
  })
})
