import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { usePlayOnce } from '~/motion/use-play-once'

describe('usePlayOnce', () => {
  it('plays on the first visit and stays still on later ones', () => {
    const first = renderHook(() => usePlayOnce('overview-test'))
    expect(first.result.current).toBe(true)
    first.rerender()
    expect(first.result.current).toBe(true)
    first.unmount()

    expect(renderHook(() => usePlayOnce('overview-test')).result.current).toBe(
      false
    )
  })
})
