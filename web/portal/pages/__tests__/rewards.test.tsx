import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { InvitesPage } from '~/pages/invites'

// At 500,000 to the dollar.
const code = (id: number, username: string, dollars: number) => ({
  id,
  name: `Code ${id}`,
  amount: dollars * 500_000,
  redeemed_at: 1_800_000_000,
  user_id: id + 20,
  username,
  inviter_id: 5,
  inviter_username: 'ann',
  inviter_active: true,
})

const REWARDS = {
  percent: 10,
  pending: [code(1, 'bob', 10), code(2, 'cat', 20)],
  rewards: [] as unknown[],
}

async function openRewards(data: Record<string, unknown> = {}) {
  const user = userEvent.setup()
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: {
      success: true,
      data: url.endsWith('/rewards')
        ? { ...REWARDS, ...data }
        : { invites: [], portal_url: '', email_verified: true },
    },
  }))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InvitesPage />
    </QueryClientProvider>
  )
  await user.click(screen.getByRole('tab', { name: 'Referral rewards' }))
  return user
}

beforeEach(async () => {
  localStorage.clear()
  await i18n.changeLanguage('en')
})

describe('Rewards', () => {
  it('lists each code with who invited whom, by name and ID', async () => {
    await openRewards()

    const row = (await screen.findByText('cat')).closest('tr')
    expect(row).toHaveTextContent('ann ID 5')
    expect(row).toHaveTextContent('cat ID 22')
    expect(row).toHaveTextContent('$20')
  })

  it('fills in the suggested share of one code and adds it', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { success: true } })
    const user = await openRewards()

    await user.click(
      await screen.findByRole('button', { name: /^Review: cat/ })
    )
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByLabelText('Reward')).toHaveValue(2)
    await user.click(
      dialog.getByRole('button', { name: /^Add .* to the balance$/ })
    )

    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/portal/admin/rewards', {
        redemption_id: 2,
        amount: 1_000_000,
      })
    )
  })

  it('does not offer to add more than was redeemed', async () => {
    const user = await openRewards()

    await user.click(
      await screen.findByRole('button', { name: /^Review: bob/ })
    )
    const dialog = within(await screen.findByRole('dialog'))
    const field = dialog.getByLabelText('Reward')
    await user.clear(field)
    await user.type(field, '11')

    expect(
      dialog.getByRole('button', { name: /^Add .* to the balance$/ })
    ).toBeDisabled()
  })

  it('declines without adding anything', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { success: true } })
    const user = await openRewards()

    await user.click(
      await screen.findByRole('button', { name: /^Review: bob/ })
    )
    await user.click(await screen.findByRole('button', { name: 'No reward' }))

    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/portal/admin/rewards', {
        redemption_id: 1,
        amount: 0,
      })
    )
  })

  it('asks what became of an unclear reward', async () => {
    const put = vi
      .spyOn(api, 'put')
      .mockResolvedValue({ data: { success: true } })
    const user = await openRewards({
      rewards: [
        {
          id: 9,
          inviter_id: 5,
          inviter_username: 'ann',
          user_id: 21,
          username: 'bob',
          amount: 500_000,
          status: 'sending',
          redeemed: 5_000_000,
          created_at: '2026-12-30T10:00:00Z',
        },
      ],
    })

    await user.click(await screen.findByRole('button', { name: 'It was not' }))

    await vi.waitFor(() =>
      expect(put).toHaveBeenCalledWith('/api/portal/admin/rewards/9', {
        added: false,
      })
    )
  })

  it('says so when there is nothing to review', async () => {
    await openRewards({ pending: [] })

    expect(await screen.findByText('Nothing to review')).toBeVisible()
  })
})
