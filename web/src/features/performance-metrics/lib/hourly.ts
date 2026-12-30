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
import type { SuccessRatePoint } from '../types'

const HOUR_SECONDS = 3600
const HOURS = 24

/** The start of an hour, and its success rate or null when nothing was called. */
export type HourlyRate = { ts: number; rate: number | null }

/** The last 24 hours, oldest first, with a place for hours without calls. */
export function toHourlyRates(
  series: SuccessRatePoint[],
  now: number
): HourlyRate[] {
  const lastHour = now - (now % HOUR_SECONDS)
  return Array.from({ length: HOURS }, (_, index) => {
    const ts = lastHour - (HOURS - 1 - index) * HOUR_SECONDS
    // The server can be set to record in steps shorter than an hour.
    const rates = series
      .filter((point) => point.ts >= ts && point.ts < ts + HOUR_SECONDS)
      .map((point) => point.success_rate)
    if (rates.length === 0) return { ts, rate: null }
    return {
      ts,
      rate: rates.reduce((sum, rate) => sum + rate, 0) / rates.length,
    }
  })
}
