import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Skeleton } from '@/components/ui/skeleton'

type StatProps = {
  icon: LucideIcon
  label: string
  value: string
  note?: string
  loading: boolean
  trend?: number[]
  /** The figure people come for: solid accent instead of a plain panel. */
  lead?: boolean
  action?: ReactNode
}

export function Stat(props: StatProps) {
  const Icon = props.icon

  return (
    <div
      data-lead={props.lead}
      className='portal-panel portal-stat flex min-w-0 flex-col justify-between gap-3 p-4 sm:p-5'
    >
      <div className='flex items-center justify-between gap-2'>
        <dt className='text-muted-foreground truncate text-sm'>
          {props.label}
        </dt>
        <span className='portal-icon flex size-8 shrink-0 items-center justify-center rounded-md max-sm:hidden'>
          <Icon aria-hidden='true' className='size-4' />
        </span>
      </div>
      <dd className='flex items-end justify-between gap-3'>
        <span className='grid min-w-0 gap-1.5'>
          {props.loading ? (
            <Skeleton className='h-8 w-24' />
          ) : (
            <span className='truncate text-2xl leading-none font-semibold sm:text-3xl'>
              {props.value}
            </span>
          )}
          <span className='text-muted-foreground h-4 truncate text-xs'>
            {props.note}
          </span>
        </span>
        {props.trend && <TrendLine values={props.trend} />}
        {props.action}
      </dd>
    </div>
  )
}

const WIDTH = 88
const HEIGHT = 34

// Shape only: the figures are in the daily usage chart below it.
function TrendLine(props: { values: number[] }) {
  const max = Math.max(...props.values)
  if (max <= 0) return null
  const points = props.values.map((value, index) => {
    const x = (index / (props.values.length - 1)) * (WIDTH - 4) + 2
    const y = HEIGHT - 3 - (value / max) * (HEIGHT - 6)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  return (
    <svg
      aria-hidden='true'
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className='text-ring h-8.5 w-22 shrink-0 max-sm:hidden'
    >
      <polygon
        points={`2,${HEIGHT} ${points.join(' ')} ${WIDTH - 2},${HEIGHT}`}
        className='portal-trend-area'
        fill='currentColor'
        fillOpacity='0.1'
      />
      <polyline
        className='portal-trend-line'
        pathLength={100}
        points={points.join(' ')}
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinejoin='round'
        strokeLinecap='round'
      />
    </svg>
  )
}
