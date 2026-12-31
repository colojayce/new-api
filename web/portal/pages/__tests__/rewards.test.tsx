import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { InvitesPage } from '~/pages/invites'

const code = (id: number, username: string, amount: number) => ({
  id,
  user_id: id,
  username,
  name: `Code ${id}`,
  amount,
  redeemed_at: 1_800_000_000,
})

const REWARDS = {
  percent: 10,
  inviters: [
    {
      id: 5,
      username: 'ann',
      active: true,
      invited: 2,
      redeemed: 15_000_000,
      rewarded: 0,
      // $10 and $20 at 500,000 to the dollar.
      pending: [code(1, 'bob', 5_000_000), code(2, 'cat', 10_000_000)],
    },
  ],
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
  it('fills in the suggested share of the ticked codes and adds it', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { success: true } })
    const user = await openRewards()

    await user.click(await screen.findByRole('button', { name: 'Review: ann' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByLabelText('Reward')).toHaveValue(3)
    await user.click(dialog.getByRole('checkbox', { name: /cat/ }))
    expect(dialog.getByLabelText('Reward')).toHaveValue(1)
    await user.click(
      dialog.getByRole('button', { name: /^Add .* to the balance$/ })
    )

    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/portal/admin/rewards', {
        inviter_id: 5,
        redemptions: [1],
        amount: 500_000,
      })
    )
  })

  it('does not offer to add more than was redeemed', async () => {
    const user = await openRewards()

    await user.click(await screen.findByRole('button', { name: 'Review: ann' }))
    const dialog = within(await screen.findByRole('dialog'))
    const field = dialog.getByLabelText('Reward')
    await user.clear(field)
    await user.type(field, '31')

    expect(
      dialog.getByRole('button', { name: /^Add .* to the balance$/ })
    ).toBeDisabled()
  })

  it('declines without adding anything', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { success: true } })
    const user = await openRewards()

    await user.click(await screen.findByRole('button', { name: 'Review: ann' }))
    await user.click(await screen.findByRole('button', { name: 'No reward' }))

    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        '/api/portal/admin/rewards',
        expect.objectContaining({ redemptions: [1, 2], amount: 0 })
      )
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
          username: 'ann',
          amount: 500_000,
          status: 'sending',
          codes: 1,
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

  it('says so when nobody has invited anyone', async () => {
    await openRewards({ inviters: [] })

    expect(
      await screen.findByText('Nobody has invited anyone yet')
    ).toBeVisible()
  })
})
