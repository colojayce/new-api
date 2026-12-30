import { useTranslation } from 'react-i18next'

import { HourlyAvailability } from '@/features/performance-metrics/components/hourly-availability'
import {
  formatUptimePct,
  getSuccessRateLevel,
  getSuccessRateTextClass,
} from '@/features/performance-metrics/lib/format'
import { useModelPerformance } from '@/features/pricing/hooks/use-model-performance'
import { cn } from '@/lib/utils'

type TileAvailabilityProps = {
  modelName: string
  group: string
}

/** The last 24 hours of a model in one group. */
export function TileAvailability(props: TileAvailabilityProps) {
  const { t } = useTranslation()
  const { data } = useModelPerformance(props.modelName, props.group)
  const metrics = data?.data
  if (!metrics?.window_end) return null

  const performance = metrics.groups?.find((item) => item.group === props.group)
  const rate = performance?.success_rate ?? Number.NaN
  // Only what needs attention is coloured.
  const healthy = !['warning', 'critical'].includes(getSuccessRateLevel(rate))

  return (
    <div className='mt-auto grid gap-2 border-t pt-4 text-xs'>
      <span className='text-muted-foreground flex items-baseline justify-between gap-3'>
        <span className='truncate'>{t('Availability (last 24h)')}</span>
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
