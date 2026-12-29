import dayjs from 'dayjs'
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { GroupBadge } from '@/components/group-badge'
import { Button } from '@/components/ui/button'
import { useUsageLogsContext } from '@/features/usage-logs/components/usage-logs-provider'
import { LOG_TYPE_ENUM } from '@/features/usage-logs/constants'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import {
  logTokenName,
  parseLogOther,
  renderLogContent,
} from '@/features/usage-logs/lib/format'
import { getLogTypeConfig } from '@/features/usage-logs/lib/utils'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

export function LogTime(props: { log: UsageLog }) {
  return (
    <time className='text-muted-foreground tabular-nums'>
      {dayjs.unix(props.log.created_at).format('HH:mm:ss')}
    </time>
  )
}

/** The row handles the click, so this is the keyboard's way in. */
export function OpenDetails() {
  const { t } = useTranslation()
  return (
    <Button variant='ghost' size='icon' aria-label={t('View details')}>
      <ChevronRight aria-hidden='true' className='text-muted-foreground' />
    </Button>
  )
}

const MASKED = '••••'

/** The key a call was made with. */
export function CallKey(props: { log: UsageLog }) {
  const { t } = useTranslation()
  const { sensitiveVisible } = useUsageLogsContext()
  const name = logTokenName(props.log, t)
  if (!name) return null

  return (
    <span
      className='text-muted-foreground block truncate'
      title={sensitiveVisible ? name : undefined}
    >
      {sensitiveVisible ? name : MASKED}
    </span>
  )
}

/** The model and its group; under them what went wrong, if anything did. */
export function CallSummary(props: {
  log: UsageLog
  /** No column for the key and no room beside the model: both go below it. */
  stacked: boolean
}) {
  const { t } = useTranslation()
  const { sensitiveVisible } = useUsageLogsContext()
  const ownGroup = useAuthStore((state) => state.auth.user?.group)
  const { log } = props
  const other = parseLogOther(log.other)
  const typeLabel = t(getLogTypeConfig(log.type, other).label)

  const failed = log.type === LOG_TYPE_ENUM.ERROR || other?.empty_failure
  const reason = failed ? (renderLogContent(other, t) ?? log.content) : ''
  // Your own group is the normal case and not worth repeating on every line.
  const group = Boolean(log.group) && log.group !== ownGroup && (
    <GroupBadge
      group={log.group}
      label={sensitiveVisible ? undefined : MASKED}
      className={cn(
        'bg-ring/15 text-ring max-w-40 px-2 text-xs',
        !props.stacked && 'shrink-0'
      )}
    />
  )

  return (
    <div className='min-w-0'>
      <div className='flex min-w-0 items-center gap-2.5'>
        <span
          className='portal-log-model min-w-0 truncate leading-snug'
          title={log.model_name}
        >
          {log.model_name}
        </span>
        {!props.stacked && group}
        {!failed && log.type !== LOG_TYPE_ENUM.CONSUME && (
          <span className='portal-log-origin text-info shrink-0'>
            {typeLabel}
          </span>
        )}
      </div>
      {props.stacked && (
        <div className='portal-log-origin mt-1 flex min-w-0 items-center gap-2'>
          {group}
          <CallKey log={log} />
        </div>
      )}
      {failed && (
        <p
          className='portal-log-origin text-destructive mt-0.5 truncate'
          title={reason}
        >
          {[typeLabel, reason].filter(Boolean).join(' · ')}
        </p>
      )}
    </div>
  )
}
