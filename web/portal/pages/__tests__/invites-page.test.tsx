import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { InvitesPage } from '~/pages/invites'

const INVITES = {
  invite_only: true,
  email_verified: true,
  portal_url: 'https://ai.example.com',
  invites: [
    {
      id: 7,
      email: null,
      code: 'OLD-ONE',
      note: 'For Bob',
      max_uses: 1,
      uses: 0,
      expires_at: null,
      expired: false,
    },
  ],
}

function renderInvites(data: Record<string, unknown> = {}) {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: {
      success: true,
      data: url.startsWith('/api/portal') ? { ...INVITES, ...data } : {},
    },
  }))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InvitesPage />
    </QueryClientProvider>
  )
}

beforeEach(async () => {
  localStorage.clear()
  await i18n.changeLanguage('en')
})

describe('InvitesPage', () => {
  it('gives a link with the new code after the #', async () => {
    const user = userEvent.setup()
    const post = vi.spyOn(api, 'post').mockResolvedValue({
      data: { success: true, data: { code: 'ABC-DEF' } },
    })
    renderInvites()

    await user.click(await screen.findByRole('button', { name: 'New code' }))
    await user.click(await screen.findByRole('button', { name: 'Create' }))

    expect(
      await screen.findByText('https://ai.example.com/sign-up#invite=ABC-DEF')
    ).toBeVisible()
    expect(post).toHaveBeenCalledWith(
      '/api/portal/admin/invites',
      expect.objectContaining({ max_uses: 1, days: 7 })
    )
  })

  it('copies a code and its link from the list', async () => {
    const user = userEvent.setup()
    renderInvites()

    await user.click(
      await screen.findByRole('button', { name: 'Copy Invitation code' })
    )
    expect(await navigator.clipboard.readText()).toBe('OLD-ONE')

    await user.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(await navigator.clipboard.readText()).toBe(
      'https://ai.example.com/sign-up#invite=OLD-ONE'
    )
  })

  it('offers no copy for a code that can no longer be shown', async () => {
    renderInvites({ invites: [{ ...INVITES.invites[0], code: '' }] })

    expect(await screen.findByText('Invitation code')).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Copy/ })).toBeNull()
  })

  it('adds each address and keeps the refused ones to correct', async () => {
    const user = userEvent.setup()
    vi.spyOn(api, 'post').mockImplementation(async (_url, body) => ({
      data: { success: (body as { email: string }).email !== 'wrong' },
    }))
    renderInvites()

    await user.click(
      await screen.findByRole('button', { name: 'Add addresses' })
    )
    const field = await screen.findByLabelText('Email addresses, one per line')
    await user.type(field, 'ann@example.com\nwrong')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await vi.waitFor(() => expect(field).toHaveValue('wrong'))
  })

  it('removes an invitation only after asking', async () => {
    const user = userEvent.setup()
    const remove = vi
      .spyOn(api, 'delete')
      .mockResolvedValue({ data: { success: true } })
    renderInvites()

    await user.click(
      await screen.findByRole('button', { name: 'Remove invitation: For Bob' })
    )
    const question = await screen.findByRole('alertdialog')
    expect(remove).not.toHaveBeenCalled()
    await user.click(
      within(question).getByRole('button', { name: 'Remove invitation' })
    )

    await vi.waitFor(() =>
      expect(remove).toHaveBeenCalledWith('/api/portal/admin/invites/7')
    )
  })

  it('warns while email verification is off', async () => {
    renderInvites({ email_verified: false })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nobody can sign up with a password yet'
    )
  })
})
