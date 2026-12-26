import { describe, expect, it } from 'vitest'

import { buildDailyTotals, buildDailyUsage } from '~/pages/overview/daily-usage'

const DAY = 24 * 3600
const start = 1_800_000_000

describe('buildDailyUsage', () => {
  it('returns one row per day and keeps days without usage at zero', () => {
    const rows = buildDailyUsage(
      [{ created_at: start + 2 * DAY + 60, model_name: 'a', quota: 7 }],
      start,
      3,
      ['a']
    )

    expect(rows.map((row) => row.model0)).toEqual([0, 0, 7])
  })

  it('adds models outside the shown list to the remainder', () => {
    const rows = buildDailyUsage(
      [
        { created_at: start, model_name: 'a', quota: 5 },
        { created_at: start, model_name: 'rare', quota: 2 },
        { created_at: start, model_name: 'rarer', quota: 1 },
      ],
      start,
      1,
      ['a']
    )

    expect(rows[0]).toMatchObject({ model0: 5, other: 3 })
  })

  it('ignores rows outside the period', () => {
    const rows = buildDailyUsage(
      [
        { created_at: start - 1, model_name: 'a', quota: 5 },
        { created_at: start + DAY, model_name: 'a', quota: 5 },
      ],
      start,
      1,
      ['a']
    )

    expect(rows[0].model0).toBe(0)
  })
})

describe('buildDailyTotals', () => {
  it('sums each day and takes the last day from live figures', () => {
    const totals = buildDailyTotals(
      [
        { created_at: start, model_name: 'a', quota: 5, count: 1 },
        { created_at: start + 60, model_name: 'b', quota: 2, count: 3 },
        { created_at: start + DAY, model_name: 'a', quota: 1, count: 1 },
      ],
      start,
      2,
      { quota: 9, requests: 4 }
    )

    expect(totals).toEqual({ quota: [7, 9], requests: [4, 4] })
  })
})
