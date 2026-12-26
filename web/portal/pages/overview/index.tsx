import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  Boxes,
  CalendarDays,
  ChartColumn,
  Coins,
  Wallet,
} from 'lucide-react'
import { useMemo, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { SectionPageLayout } from '@/components/layout'
import { Skeleton } from '@/components/ui/skeleton'
import { getUserQuotaDates } from '@/features/dashboard/api'
import { getUserProfile } from '@/features/profile/api'
import { getUserLogs, getUserLogStats } from '@/features/usage-logs/api'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber, formatQuota } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { computeTimeRange } from '@/lib/time'
import { LinkButton } from '~/components/link-button'
import { Panel } from '~/components/panel'
import { TextLink } from '~/components/text-link'
import { usePlayOnce } from '~/motion/use-play-once'

import { buildDailyTotals, buildDailyUsage } from './daily-usage'
import { MODEL_COLORS } from './model-colors'
import { MyKeys } from './my-keys'
import { RecentCalls } from './recent-calls'
import { Stat } from './stat'
import { UsageChart } from './usage-chart'
import { summarizeUsage, type ModelUsage } from './usage-summary'

const PERIOD_DAYS = 7
const DAY_SECONDS = 24 * 3600
const CONSUME_LOG_TYPE = 2

export function OverviewPage() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const range = useMemo(
    () => computeTimeRange(PERIOD_DAYS - 1, undefined, undefined, true),
    []
  )

  const firstVisit = usePlayOnce('overview')

  const profileQuery = useQuery({
    queryKey: ['portal', 'profile'],
    queryFn: async () => requireServerSuccess(await getUserProfile()),
  })
  const usageQuery = useQuery({
    queryKey: ['portal', 'usage', range.start_timestamp],
    queryFn: async () =>
      requireServerSuccess(
        await getUserQuotaDates({ ...range, default_time: 'day' })
      ),
  })
  const todayStart = range.end_timestamp + 1 - DAY_SECONDS
  const todayQuery = useQuery({
    queryKey: ['portal', 'today', todayStart],
    queryFn: async () => {
      const period = {
        type: CONSUME_LOG_TYPE,
        start_timestamp: todayStart,
        end_timestamp: range.end_timestamp,
      }
      const [stats, logs] = await Promise.all([
        getUserLogStats(period),
        getUserLogs({ ...period, p: 1, page_size: 1 }),
      ])
      return {
        quota: requireServerSuccess(stats).data?.quota ?? 0,
        requests: requireServerSuccess(logs).data?.total ?? 0,
      }
    },
  })

  const usageItems = useMemo(
    () => usageQuery.data?.data ?? [],
    [usageQuery.data]
  )
  const today = todayQuery.data ?? { quota: 0, requests: 0 }
  const summary = useMemo(
    () => summarizeUsage(usageItems, todayStart, today.quota),
    [usageItems, todayStart, today.quota]
  )
  const profile = profileQuery.data?.data
  // Colour follows the model, not its rank, so a busier day repaints nothing.
  const chartModels = useMemo(
    () => summary.topModels.map((item) => item.model).sort(),
    [summary.topModels]
  )
  const dailyUsage = useMemo(
    () =>
      buildDailyUsage(
        usageItems,
        range.start_timestamp,
        PERIOD_DAYS,
        chartModels
      ),
    [usageItems, range.start_timestamp, chartModels]
  )
  const trends = useMemo(
    () =>
      buildDailyTotals(usageItems, range.start_timestamp, PERIOD_DAYS, {
        quota: today.quota,
        requests: today.requests,
      }),
    [usageItems, range.start_timestamp, today.quota, today.requests]
  )
  const failed =
    profileQuery.isError || usageQuery.isError || todayQuery.isError

  let chartHint = t(
    'Your daily usage will be charted here after the first call.'
  )
  if (today.requests > 0) {
    chartHint = t(
      'Recent calls are being counted. The chart updates every few minutes.'
    )
  } else if ((profile?.request_count ?? 0) > 0) {
    chartHint = t('Your daily usage will be charted here after the next call.')
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('Overview')}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        {failed ? (
          <ErrorState
            title={t('Usage could not be loaded')}
            onRetry={() => {
              void profileQuery.refetch()
              void usageQuery.refetch()
              void todayQuery.refetch()
            }}
          />
        ) : (
          <div
            data-draw={firstVisit}
            className='grid w-full grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]'
          >
            <dl className='grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-2 xl:grid-cols-4'>
              <Stat
                lead
                icon={Wallet}
                label={t('Remaining balance')}
                value={formatQuota(profile?.quota ?? 0)}
                note={t('{{amount}} used in total', {
                  amount: formatQuota(profile?.used_quota ?? 0),
                })}
                loading={profileQuery.isPending}
                action={
                  <LinkButton to='/wallet' variant='outline'>
                    {t('Redeem code')}
                  </LinkButton>
                }
              />
              <Stat
                icon={Coins}
                label={t('Used today')}
                value={formatQuota(today.quota)}
                note={t('{{value}} yesterday', {
                  value: formatQuota(trends.quota.at(-2) ?? 0),
                })}
                loading={todayQuery.isPending}
                trend={trends.quota}
              />
              <Stat
                icon={Activity}
                label={t('Requests today')}
                value={formatNumber(today.requests, locale)}
                note={t('{{value}} yesterday', {
                  value: formatNumber(trends.requests.at(-2) ?? 0, locale),
                })}
                loading={todayQuery.isPending}
                trend={trends.requests}
              />
              <Stat
                icon={CalendarDays}
                label={t('Last 7 days')}
                value={formatQuota(summary.periodQuota)}
                note={t('{{amount}} a day on average', {
                  amount: formatQuota(summary.periodQuota / PERIOD_DAYS),
                })}
                loading={usageQuery.isPending || todayQuery.isPending}
              />
            </dl>
            <Panel icon={ChartColumn} title={t('Daily usage')}>
              {usageQuery.isPending && <Skeleton className='h-64 w-full' />}
              {usageQuery.isSuccess && usageItems.length === 0 && (
                <EmptyState
                  icon={ChartColumn}
                  className='min-h-64'
                  title={
                    today.requests > 0
                      ? t('Counting your usage')
                      : t('No usage in the last 7 days')
                  }
                  description={chartHint}
                />
              )}
              {usageItems.length > 0 && (
                <UsageChart rows={dailyUsage} models={chartModels} />
              )}
            </Panel>
            <Panel
              icon={Boxes}
              title={t('Most used models')}
              action={<TextLink to='/pricing'>{t('All models')}</TextLink>}
            >
              {summary.topModels.length === 0 ? (
                <p className='text-muted-foreground text-sm'>
                  {t('Models you call will show up here.')}
                </p>
              ) : (
                <ul className='grid gap-4.5'>
                  {summary.topModels.map((item, index) => (
                    <ModelRow
                      key={item.model}
                      usage={item}
                      order={index}
                      color={MODEL_COLORS[chartModels.indexOf(item.model)]}
                    />
                  ))}
                </ul>
              )}
            </Panel>
            <RecentCalls />
            <MyKeys />
          </div>
        )}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}

// The list doubles as the chart's legend and its readable values.
function ModelRow(props: { usage: ModelUsage; color: string; order: number }) {
  return (
    <li className='grid gap-2'>
      <div className='flex items-center gap-2.5 text-sm'>
        <span
          aria-hidden='true'
          className='size-2.5 shrink-0 rounded-full'
          style={{ background: props.color }}
        />
        <span className='min-w-0 flex-1 truncate' title={props.usage.model}>
          {props.usage.model}
        </span>
        <span className='shrink-0 font-medium tabular-nums'>
          {formatQuota(props.usage.quota)}
        </span>
      </div>
      <div
        aria-hidden='true'
        className='portal-well h-1.5 overflow-hidden rounded-full'
      >
        <div
          className='portal-meter h-full rounded-full'
          style={
            {
              '--order': props.order,
              background: props.color,
              width: `${props.usage.share * 100}%`,
            } as CSSProperties
          }
        />
      </div>
    </li>
  )
}
