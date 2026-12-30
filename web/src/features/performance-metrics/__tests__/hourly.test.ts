/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { describe, expect, it } from 'vitest'

import { toHourlyRates } from '../lib/hourly'

const HOUR = 3600
const NOON = 1_800_000_000 - (1_800_000_000 % HOUR)

describe('toHourlyRates', () => {
  it('keeps a place for every hour, the current one last', () => {
    const hours = toHourlyRates(
      [
        { ts: NOON - 23 * HOUR, success_rate: 50 },
        { ts: NOON, success_rate: 100 },
      ],
      NOON + 1800
    )

    expect(hours).toHaveLength(24)
    expect(hours[0]).toEqual({ ts: NOON - 23 * HOUR, rate: 50 })
    expect(hours[23]).toEqual({ ts: NOON, rate: 100 })
    expect(hours.slice(1, 23).every((hour) => hour.rate === null)).toBe(true)
  })

  it('joins steps shorter than an hour and drops older ones', () => {
    const hours = toHourlyRates(
      [
        { ts: NOON - 24 * HOUR, success_rate: 0 },
        { ts: NOON, success_rate: 100 },
        { ts: NOON + 300, success_rate: 50 },
      ],
      NOON + 600
    )

    expect(hours.filter((hour) => hour.rate !== null)).toEqual([
      { ts: NOON, rate: 75 },
    ])
  })
})
