import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { ReferralPage } from '~/pages/referral-page'

function renderReferral() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ReferralPage />
    </QueryClientProvider>
  )
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('ReferralPage', () => {
  it('shows the own code, a link with it, and how many people used it', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: { code: 'Ab3d', invited: 4, rewarded: 1_000_000 },
      },
    })
    renderReferral()

    expect(await screen.findByText('Ab3d')).toBeVisible()
    expect(
      screen.getByText(`${window.location.origin}/sign-up#invite=Ab3d`)
    ).toBeVisible()
    expect(screen.getByText('4')).toBeVisible()
  })

  it('shows no zero when it cannot be read', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('down'))
    renderReferral()

    expect(
      await screen.findByText('Your invitations could not be loaded')
    ).toBeVisible()
    expect(screen.queryByText('0')).toBeNull()
  })
})
