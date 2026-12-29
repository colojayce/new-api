import type { ColumnDef } from '@tanstack/react-table'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { LogCostDisplay } from '@/features/usage-logs/components/log-cost-display'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import { parseLogOther } from '@/features/usage-logs/lib/format'
import { isTimingLogType } from '@/features/usage-logs/lib/utils'
import { useMediaQuery } from '@/hooks'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber } from '@/lib/format'

import { CallKey, CallSummary, LogTime, OpenDetails } from './call-cells'

/**
 * Header and cell classes. On wide screens the columns share the room, so the
 * numbers do not end up far from the call they belong to.
 */
export const CALL_COLUMN_CLASSES: Record<string, string> = {
  created_at: 'w-px pl-5 pr-6',
  model_name: 'w-full max-w-0 xl:w-[47%] 2xl:w-[42%]',
  token_name: 'w-[9%] max-w-0 pl-6 2xl:w-[16%]',
  prompt_tokens: 'w-px pl-6 text-right',
  use_time: 'w-px pl-6 text-right',
  quota: 'w-px pl-6 text-right',
  details: 'w-px pl-3 pr-3',
}

export function useCallColumns(): ColumnDef<UsageLog>[] {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  // Beside the sidebar, a narrower window has no room for every column.
  const showDuration = useMediaQuery('(min-width: 1024px)')
  const showKey = useMediaQuery('(min-width: 1280px)')

  return useMemo(() => {
    const columns: ColumnDef<UsageLog>[] = [
      {
        accessorKey: 'created_at',
        header: t('Time'),
        enableHiding: false,
        cell: ({ row }) => <LogTime log={row.original} />,
      },
      {
        accessorKey: 'model_name',
        header: t('Model'),
        enableHiding: false,
        cell: ({ row }) => (
          <CallSummary log={row.original} stacked={!showKey} />
        ),
      },
      {
        accessorKey: 'token_name',
        header: t('API Key'),
        cell: ({ row }) => <CallKey log={row.original} />,
      },
      {
        accessorKey: 'prompt_tokens',
        header: t('Input / output tokens'),
        cell: ({ row }) => {
          const { prompt_tokens: input, completion_tokens: output } =
            row.original
          if (!input && !output) return null
          return (
            <span className='text-muted-foreground tabular-nums'>
              {formatNumber(input, locale)} / {formatNumber(output, locale)}
            </span>
          )
        },
      },
      {
        accessorKey: 'use_time',
        header: t('Duration'),
        cell: ({ row }) =>
          isTimingLogType(row.original.type) && (
            <span className='text-muted-foreground tabular-nums'>
              {row.original.use_time > 0
                ? t('{{count}} s', { count: row.original.use_time })
                : t('Under 1 s')}
            </span>
          ),
      },
      {
        accessorKey: 'quota',
        header: t('Cost'),
        cell: ({ row }) => (
          <div className='portal-log-cost'>
            <LogCostDisplay
              quota={row.original.quota}
              other={parseLogOther(row.original.other)}
            />
          </div>
        ),
      },
      {
        id: 'details',
        header: () => <span className='sr-only'>{t('Details')}</span>,
        enableHiding: false,
        cell: () => <OpenDetails />,
      },
    ]
    return columns.filter((column) => {
      const id = 'accessorKey' in column ? column.accessorKey : column.id
      if (id === 'use_time') return showDuration
      if (id === 'token_name') return showKey
      return true
    })
  }, [locale, showDuration, showKey, t])
}
