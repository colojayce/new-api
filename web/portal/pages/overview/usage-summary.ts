import type { QuotaDataItem } from '@/features/dashboard/types'

export type ModelUsage = {
  model: string
  quota: number
  requests: number
  share: number
}

export type UsageSummary = { periodQuota: number; topModels: ModelUsage[] }

const TOP_MODEL_COUNT = 5

/**
 * `items` come from statistics the server writes every few minutes, so today's
 * part of the total is taken from the live log amount instead.
 */
export function summarizeUsage(
  items: QuotaDataItem[],
  todayStart: number,
  liveTodayQuota: number
): UsageSummary {
  let countedQuota = 0
  let quotaBeforeToday = 0
  const byModel = new Map<string, { quota: number; requests: number }>()

  for (const item of items) {
    const quota = Number(item.quota) || 0
    countedQuota += quota
    if (item.created_at < todayStart) quotaBeforeToday += quota
    if (!item.model_name) continue
    const model = byModel.get(item.model_name) ?? { quota: 0, requests: 0 }
    model.quota += quota
    model.requests += Number(item.count) || 0
    byModel.set(item.model_name, model)
  }

  const topModels = [...byModel]
    .map(([model, total]) => ({
      model,
      ...total,
      share: countedQuota > 0 ? total.quota / countedQuota : 0,
    }))
    .sort((a, b) => b.quota - a.quota || b.requests - a.requests)
    .slice(0, TOP_MODEL_COUNT)

  return { periodQuota: quotaBeforeToday + liveTodayQuota, topModels }
}
