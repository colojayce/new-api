import { useQuery } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { ScrollText } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getUserLogs } from '@/features/usage-logs/api'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber, formatQuota } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { Panel } from '~/components/panel'
import { TextLink } from '~/components/text-link'

const CONSUME_LOG_TYPE = 2
const CALL_COUNT = 5

export function RecentCalls() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const query = useQuery({
    queryKey: ['portal', 'recent-calls'],
    queryFn: async () =>
      requireServerSuccess(
        await getUserLogs({
          type: CONSUME_LOG_TYPE,
          p: 1,
          page_size: CALL_COUNT,
        })
      ),
  })
  const calls = (query.data?.data?.items ?? []) as UsageLog[]

  return (
    <Panel
      icon={ScrollText}
      title={t('Recent calls')}
      action={<TextLink to='/usage-logs/common'>{t('View all')}</TextLink>}
    >
      {query.isPending && <Skeleton className='h-48 w-full' />}
      {!query.isPending && calls.length === 0 && (
        <p className='text-muted-foreground text-sm'>
          {query.isError
            ? t('Recent calls could not be loaded')
            : t('Your calls will be listed here.')}
        </p>
      )}
      {calls.length > 0 && (
        <Table className='portal-mini-table'>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Time')}</TableHead>
              <TableHead>{t('Model')}</TableHead>
              <TableHead className='max-md:hidden'>{t('API Key')}</TableHead>
              <TableHead className='text-right max-sm:hidden'>
                {t('Tokens')}
              </TableHead>
              <TableHead className='text-right'>{t('Cost')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {calls.map((call) => (
              <TableRow key={call.id}>
                <TableCell className='text-muted-foreground tabular-nums'>
                  {dayjs.unix(call.created_at).format('MM-DD HH:mm')}
                </TableCell>
                <TableCell className='max-w-40 truncate font-medium sm:max-w-56'>
                  {call.model_name}
                </TableCell>
                <TableCell className='text-muted-foreground max-w-36 truncate max-md:hidden'>
                  {call.token_name}
                </TableCell>
                <TableCell className='text-right tabular-nums max-sm:hidden'>
                  {formatNumber(
                    call.prompt_tokens + call.completion_tokens,
                    locale
                  )}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {formatQuota(call.quota)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Panel>
  )
}
