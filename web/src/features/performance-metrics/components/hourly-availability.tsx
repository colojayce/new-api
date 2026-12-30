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
import { useTranslation } from 'react-i18next'

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import dayjs from '@/lib/dayjs'
import { cn } from '@/lib/utils'

import {
  formatUptimePct,
  getSuccessRateLevel,
  type SuccessRateLevel,
} from '../lib/format'
import { toHourlyRates } from '../lib/hourly'
import type { PerformanceGroup } from '../types'

// Softer than the dots elsewhere: a row of 24 bars is a lot of colour.
const BAR_CLASS: Record<SuccessRateLevel, string> = {
  excellent: 'bg-emerald-500/50',
  good: 'bg-emerald-500/35',
  warning: 'bg-amber-500/50',
  critical: 'bg-red-500/50',
  unknown: 'bg-muted-foreground/15',
}

type HourlyAvailabilityProps = {
  /** Undefined when the group had no calls. */
  performance?: PerformanceGroup
  /** The server's clock, in seconds. */
  now: number
  /** Tells the hour and its rate under the pointer. */
  withTooltips?: boolean
  className?: string
}

/** One bar for each of the last 24 hours, gray where nothing was called. */
export function HourlyAvailability(props: HourlyAvailabilityProps) {
  const { t } = useTranslation()
  const hours = toHourlyRates(props.performance?.series ?? [], props.now)
  const overall = formatUptimePct(props.performance?.success_rate ?? Number.NaN)

  return (
    <div
      role='img'
      aria-label={`${t('Availability (last 24h)')}: ${overall}`}
      className={cn('flex h-4 items-stretch gap-0.5', props.className)}
    >
      {hours.map((hour) => {
        const className = cn(
          'min-w-0 flex-1 rounded-xs',
          BAR_CLASS[getSuccessRateLevel(hour.rate ?? Number.NaN)]
        )
        if (!props.withTooltips) {
          return <span key={hour.ts} className={className} />
        }
        return (
          <Tooltip key={hour.ts}>
            <TooltipTrigger render={<span className={className} />} />
            <TooltipContent side='top' className='text-xs tabular-nums'>
              {dayjs.unix(hour.ts).format('MM-DD HH:mm')}{' '}
              {formatUptimePct(hour.rate ?? Number.NaN)}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}
