import dayjs from 'dayjs'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts'

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { formatQuota } from '@/lib/format'

import type { DailyUsageRow } from './daily-usage'
import { MODEL_COLORS, OTHER_COLOR } from './model-colors'

const AXIS_TICK = { fill: 'var(--muted-foreground)', fontSize: 12 }
const SEGMENT_GAP = 2

type UsageChartProps = { rows: DailyUsageRow[]; models: string[] }

// The dashboard's own chart fixes its colours inside its data builder, so it
// cannot follow the portal theme.
export function UsageChart(props: UsageChartProps) {
  const { t } = useTranslation()
  const config: ChartConfig = { other: { label: t('Other models') } }
  const series = props.models.map((model, index) => {
    const key = `model${index}`
    config[key] = { label: model }
    return { key, color: MODEL_COLORS[index] }
  })
  if (props.rows.some((row) => row.other > 0)) {
    series.push({ key: 'other', color: OTHER_COLOR })
  }

  return (
    <ChartContainer config={config} className='aspect-auto h-64 w-full'>
      <BarChart data={props.rows} margin={{ top: 8, right: 0, left: 0 }}>
        <CartesianGrid vertical={false} strokeOpacity={0.5} />
        <XAxis
          dataKey='day'
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          tickFormatter={(day: number) => dayjs.unix(day).format('MM-DD')}
        />
        <YAxis
          width={56}
          tickCount={4}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) => formatQuota(value)}
        />
        <ChartTooltip
          cursor={{ fill: 'rgb(255 255 255 / 6%)' }}
          content={
            <ChartTooltipContent
              className='portal-popover'
              labelFormatter={(_, payload) =>
                dayjs
                  .unix(Number(payload[0]?.payload?.day))
                  .format('YYYY-MM-DD')
              }
              formatter={(value, name, item) =>
                Number(value) > 0 && (
                  <span className='flex w-full items-center gap-2'>
                    <span
                      aria-hidden='true'
                      className='size-2 rounded-full'
                      style={{ background: item.color }}
                    />
                    <span className='text-muted-foreground flex-1'>
                      {config[String(name)]?.label}
                    </span>
                    <span className='tabular-nums'>
                      {formatQuota(Number(value))}
                    </span>
                  </span>
                )
              }
            />
          }
        />
        {series.map((item, index) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            stackId='usage'
            fill={item.color}
            maxBarSize={24}
            shape={(shape: BarShapeProps) => (
              <StackSegment
                shape={shape}
                seriesAbove={series.slice(index + 1).map((above) => above.key)}
              />
            )}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ChartContainer>
  )
}

// Only the top of a column is rounded, and which model is on top varies by day.
function StackSegment(props: { shape: BarShapeProps; seriesAbove: string[] }) {
  const { x, y, width, height, fill, payload, index, background } = props.shape
  if (!height || height <= 0) return null
  const isTop = props.seriesAbove.every((key) => !payload?.[key])

  return (
    <Rectangle
      className='portal-bar'
      style={
        {
          '--order': index,
          // Grow the whole column from the axis, not each piece from itself.
          transformBox: 'view-box',
          transformOrigin: `0 ${Number(background?.y) + Number(background?.height)}px`,
        } as CSSProperties
      }
      x={x}
      y={isTop ? y : Number(y) + SEGMENT_GAP}
      width={width}
      height={Math.max(isTop ? height : height - SEGMENT_GAP, 1)}
      fill={fill}
      radius={isTop ? [5, 5, 0, 0] : 0}
    />
  )
}
