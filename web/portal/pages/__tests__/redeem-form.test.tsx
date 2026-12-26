import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { RedeemForm } from '~/pages/balance/redeem-form'

function renderForm(enabled: boolean) {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: {
      success: true,
      data:
        url === '/api/user/topup/info' ? { enable_redemption: enabled } : {},
    },
  }))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RedeemForm />
    </QueryClientProvider>
  )
}

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('RedeemForm', () => {
  it('redeems a pasted code without its surrounding spaces, then clears it', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { success: true, data: 500_000 } })
    const user = userEvent.setup()
    renderForm(true)

    const input = await screen.findByLabelText('Redemption Code')
    await user.type(input, '  abc123 {Enter}')

    expect(post).toHaveBeenCalledWith('/api/user/topup', { key: 'abc123' })
    await vi.waitFor(() => expect(input).toHaveValue(''))
  })

  it('keeps the code when it is refused, so a typo can be fixed', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({
      data: { success: false, message: 'Redemption failed' },
    })
    const user = userEvent.setup()
    renderForm(true)

    const input = await screen.findByLabelText('Redemption Code')
    await user.type(input, 'wrong{Enter}')

    await vi.waitFor(() => expect(input).toBeEnabled())
    expect(input).toHaveValue('wrong')
  })

  it('says so when the administrator has not switched codes on', async () => {
    renderForm(false)

    expect(
      await screen.findByText(
        'Redemption is not switched on yet. Ask your administrator.'
      )
    ).toBeVisible()
    expect(screen.queryByLabelText('Redemption Code')).toBeNull()
  })
})
