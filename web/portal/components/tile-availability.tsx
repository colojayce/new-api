import { useTranslation } from 'react-i18next'

import { HourlyAvailability } from '@/features/performance-metrics/components/hourly-availability'
import {
  formatUptimePct,
  getSuccessRateTextClass,
} from '@/features/performance-metrics/lib/format'
import { useModelPerformance } from '@/features/pricing/hooks/use-model-performance'
import { cn } from '@/lib/utils'

type TileAvailabilityProps = {
  modelName: string
  groups: string[]
}

/** The last 24 hours of a model, apart for each group. */
export function TileAvailability(props: TileAvailabilityProps) {
  const { t } = useTranslation()
  // Asked for as the details do, so opening them needs no second request.
  const { data } = useModelPerformance(
    props.modelName,
    props.groups.length === 1 ? props.groups[0] : undefined
  )
  const metrics = data?.data
  if (!metrics?.window_end) return null
  const now = metrics.window_end

  return (
    <ul className='grid gap-3 border-t pt-4'>
      {props.groups.map((group) => {
        const performance = metrics.groups?.find((item) => item.group === group)
        const rate = performance?.success_rate ?? Number.NaN
        return (
          <li key={group} className='grid gap-1.5 text-xs'>
            <span className='flex items-baseline justify-between gap-3'>
              <span className='text-muted-foreground truncate' title={group}>
                {props.groups.length > 1 ? group : t('Availability (last 24h)')}
              </span>
              <span
                className={cn(
                  'shrink-0 font-medium tabular-nums',
                  getSuccessRateTextClass(rate)
                )}
              >
                {formatUptimePct(rate)}
              </span>
            </span>
            <HourlyAvailability performance={performance} now={now} />
          </li>
        )
      })}
    </ul>
  )
}
