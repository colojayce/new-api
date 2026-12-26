import type { QuotaDataItem } from '@/features/dashboard/types'

const DAY_SECONDS = 24 * 3600

export type DailyUsageRow = {
  /** Start of the day, Unix seconds. */
  day: number
  other: number
  /** Quota of `models[n]`, under the key `model{n}`. */
  [modelKey: `model${number}`]: number
}

export function buildDailyUsage(
  items: QuotaDataItem[],
  periodStart: number,
  days: number,
  models: string[]
): DailyUsageRow[] {
  const rows = Array.from({ length: days }, (_, index) => {
    const row: DailyUsageRow = {
      day: periodStart + index * DAY_SECONDS,
      other: 0,
    }
    for (const modelIndex of models.keys()) row[`model${modelIndex}`] = 0
    return row
  })

  for (const item of items) {
    const row = rows[Math.floor((item.created_at - periodStart) / DAY_SECONDS)]
    if (!row) continue
    const quota = Number(item.quota) || 0
    const modelIndex = models.indexOf(item.model_name ?? '')
    if (modelIndex === -1) row.other += quota
    else row[`model${modelIndex}`] += quota
  }
  return rows
}

export type LiveToday = { quota: number; requests: number }

/** Day totals for the trend lines, oldest first, ending with today's live ones. */
export function buildDailyTotals(
  items: QuotaDataItem[],
  periodStart: number,
  days: number,
  today: LiveToday
): { quota: number[]; requests: number[] } {
  const quota = Array.from({ length: days }, () => 0)
  const requests = Array.from({ length: days }, () => 0)

  for (const item of items) {
    const day = Math.floor((item.created_at - periodStart) / DAY_SECONDS)
    if (day < 0 || day >= days) continue
    quota[day] += Number(item.quota) || 0
    requests[day] += Number(item.count) || 0
  }
  quota[days - 1] = today.quota
  requests[days - 1] = today.requests
  return { quota, requests }
}
