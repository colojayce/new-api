import { keepPreviousData, useQuery } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getUserLogs } from '@/features/usage-logs/api'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import {
  parseLogOther,
  renderAuditContent,
  renderLogContent,
} from '@/features/usage-logs/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'

const TOPUP_LOG_TYPE = 1
const PAGE_SIZE = 10
// The server writes amounts with six decimals: 10.000000 reads better as 10.00.
const EXCESS_ZEROS = /(\.\d{2}\d*?)0+(?!\d)/g

/** Codes redeemed and amounts an administrator added or took away. */
export function BalanceHistory() {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: ['portal', 'balance-history', page],
    queryFn: async () =>
      requireServerSuccess(
        await getUserLogs({
          type: TOPUP_LOG_TYPE,
          p: page,
          page_size: PAGE_SIZE,
        })
      ),
    placeholderData: keepPreviousData,
  })
  const entries = (query.data?.data?.items ?? []) as UsageLog[]
  const pageCount = Math.ceil((query.data?.data?.total ?? 0) / PAGE_SIZE)

  if (query.isPending) return <Skeleton className='h-40 w-full' />
  if (entries.length === 0) {
    return (
      <p className='text-muted-foreground text-sm'>
        {query.isError
          ? t('Balance changes could not be loaded')
          : t('Redeemed codes and adjustments will be listed here.')}
      </p>
    )
  }

  return (
    <>
      <ul className='-my-3 divide-y'>
        {entries.map((entry) => {
          const other = parseLogOther(entry.other)
          const text =
            renderAuditContent(other, t) ??
            renderLogContent(other, t) ??
            entry.content
          return (
            <li
              key={entry.id}
              className='flex flex-col gap-x-6 gap-y-1 py-3 text-sm sm:flex-row'
            >
              <time className='text-muted-foreground shrink-0 tabular-nums'>
                {dayjs.unix(entry.created_at).format('YYYY-MM-DD HH:mm')}
              </time>
              <span className='min-w-0 break-words'>
                {text.replaceAll(EXCESS_ZEROS, '$1')}
              </span>
            </li>
          )
        })}
      </ul>
      {pageCount > 1 && (
        <div className='mt-5 flex items-center justify-end gap-3 text-sm'>
          <span className='text-muted-foreground'>
            {t('Page {{current}} of {{total}}', {
              current: page,
              total: pageCount,
            })}
          </span>
          <Button
            variant='outline'
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t('Previous page')}
          </Button>
          <Button
            variant='outline'
            disabled={page >= pageCount}
            onClick={() => setPage(page + 1)}
          >
            {t('Next page')}
          </Button>
        </div>
      )}
    </>
  )
}
