import { useTranslation } from 'react-i18next'

import { HourlyAvailability } from '@/features/performance-metrics/components/hourly-availability'
import {
  formatUptimePct,
  getSuccessRateLevel,
  getSuccessRateTextClass,
} from '@/features/performance-metrics/lib/format'
import type { PerformanceGroup } from '@/features/performance-metrics/types'
import { useModelPerformance } from '@/features/pricing/hooks/use-model-performance'
import { cn } from '@/lib/utils'

type TileAvailabilityProps = {
  modelName: string
  /** One when it was chosen. Of several, the most available one is shown. */
  groups: string[]
}

/** The last 24 hours of a model in one group. */
export function TileAvailability(props: TileAvailabilityProps) {
  const { t } = useTranslation()
  // Asked for as the details do, so opening them needs no second request.
  const { data } = useModelPerformance(
    props.modelName,
    props.groups.length === 1 ? props.groups[0] : undefined
  )
  const metrics = data?.data
  if (!metrics?.window_end) return null

  const performance = metrics.groups
    ?.filter((item) => props.groups.includes(item.group))
    .reduce<PerformanceGroup | undefined>(
      (best, item) =>
        best && best.success_rate >= item.success_rate ? best : item,
      undefined
    )
  const rate = performance?.success_rate ?? Number.NaN
  // Only what needs attention is coloured.
  const healthy = !['warning', 'critical'].includes(getSuccessRateLevel(rate))

  return (
    <div className='mt-auto grid gap-2 border-t pt-4 text-xs'>
      <span className='text-muted-foreground flex items-baseline justify-between gap-3'>
        <span className='truncate'>
          {t('Availability (last 24h)')}
          {/* Named, so it is not taken for all groups together. */}
          {props.groups.length > 1 && performance && ` · ${performance.group}`}
        </span>
        <span
          className={cn(
            'shrink-0 font-medium tabular-nums',
            !healthy && getSuccessRateTextClass(rate)
          )}
        >
          {formatUptimePct(rate)}
        </span>
      </span>
      <HourlyAvailability performance={performance} now={metrics.window_end} />
    </div>
  )
}
