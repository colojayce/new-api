import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'

import { formatLogDay } from '~/pages/usage-logs/log-day'

const NOW = dayjs('2026-01-02T10:00:00')

describe('formatLogDay', () => {
  it.each([
    ['2026-01-02T00:00:00', 'Today · Friday, January 2'],
    ['2026-01-01T23:59:59', 'Thursday, January 1'],
    ['2025-12-31T12:00:00', 'Wednesday, December 31, 2025'],
  ])('names the day of %s', (time, expected) => {
    expect(formatLogDay(dayjs(time).unix(), 'en', 'Today', NOW)).toBe(expected)
  })
})
