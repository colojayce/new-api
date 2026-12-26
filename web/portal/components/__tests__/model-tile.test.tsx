import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PricingModel } from '@/features/pricing/types'
import { ModelTile } from '~/components/model-tile'

const model = {
  id: 1,
  model_name: 'demo-model',
  vendor_name: 'Demo',
  quota_type: 0,
  model_ratio: 1.25,
  completion_ratio: 4,
  model_price: 0,
  enable_groups: ['default'],
  group_ratio: { default: 1 },
  supported_endpoint_types: ['openai'],
} as unknown as PricingModel

beforeEach(async () => {
  await i18n.changeLanguage('en')
})

describe('ModelTile', () => {
  it('shows the name with input and output prices', () => {
    render(<ModelTile model={model} onOpen={() => undefined} />)

    expect(screen.getByRole('button', { name: 'demo-model' })).toBeVisible()
    expect(screen.getByTitle('2.5')).toBeVisible()
    expect(screen.getByTitle('10')).toBeVisible()
  })

  it('leaves the description out when there is none', () => {
    render(<ModelTile model={model} onOpen={() => undefined} />)

    expect(screen.queryByText('No description available.')).toBeNull()
  })

  it('opens the details from the name, by mouse or keyboard', async () => {
    const onOpen = vi.fn()
    const user = userEvent.setup()
    render(<ModelTile model={model} onOpen={onOpen} />)

    await user.click(screen.getByRole('button', { name: 'demo-model' }))
    await user.keyboard('{Enter}')

    expect(onOpen.mock.calls).toEqual([['demo-model'], ['demo-model']])
  })

  it('copies the name without opening the details', async () => {
    const onOpen = vi.fn()
    const user = userEvent.setup()
    render(<ModelTile model={model} onOpen={onOpen} />)

    await user.click(screen.getByRole('button', { name: 'Copy model name' }))

    expect(await navigator.clipboard.readText()).toBe('demo-model')
    expect(onOpen).not.toHaveBeenCalled()
  })
})
