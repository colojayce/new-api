import { describe, expect, it } from 'vitest'

import { brandColor, DEFAULT_BRAND_COLOR } from '~/lib/brand-color'

describe('brandColor', () => {
  it('recognises a brand from the model icon', () => {
    expect(brandColor({ model_name: 'x', icon: 'Claude.Color' })).toBe(
      '#e08a6b'
    )
  })

  it('falls back to the vendor, then to the model name', () => {
    expect(brandColor({ model_name: 'x', vendor_name: 'OpenAI' })).toBe(
      brandColor({ model_name: 'gpt-4o' })
    )
  })

  it('uses the portal accent for brands it does not know', () => {
    expect(brandColor({ model_name: 'in-house-model' })).toBe(
      DEFAULT_BRAND_COLOR
    )
  })
})
