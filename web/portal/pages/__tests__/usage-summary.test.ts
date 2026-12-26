import { describe, expect, it } from 'vitest'

import { summarizeUsage } from '~/pages/overview/usage-summary'

const DAY = 24 * 3600
const todayStart = 1_800_000_000

describe('summarizeUsage', () => {
  it('counts today from live logs instead of the delayed statistics', () => {
    const summary = summarizeUsage(
      [
        { created_at: todayStart - DAY, model_name: 'a', quota: 5, count: 1 },
        { created_at: todayStart, model_name: 'a', quota: 7, count: 2 },
      ],
      todayStart,
      10
    )

    expect(summary.periodQuota).toBe(15)
  })

  it('ranks models by usage and merges rows of the same model', () => {
    const summary = summarizeUsage(
      [
        { created_at: todayStart, model_name: 'small', quota: 3, count: 1 },
        { created_at: todayStart, model_name: 'big', quota: 4, count: 1 },
        { created_at: todayStart, model_name: 'big', quota: 4, count: 1 },
      ],
      todayStart,
      11
    )

    expect(summary.topModels).toEqual([
      { model: 'big', quota: 8, requests: 2, share: 8 / 11 },
      { model: 'small', quota: 3, requests: 1, share: 3 / 11 },
    ])
  })

  it('returns zeros when there is no usage', () => {
    expect(summarizeUsage([], todayStart, 0)).toEqual({
      periodQuota: 0,
      topModels: [],
    })
  })

  it('keeps free models in the ranking with a zero share', () => {
    const summary = summarizeUsage(
      [{ created_at: todayStart, model_name: 'free', quota: 0, count: 3 }],
      todayStart,
      0
    )

    expect(summary.topModels).toEqual([
      { model: 'free', quota: 0, requests: 3, share: 0 },
    ])
  })
})
