import dayjs from 'dayjs'
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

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

/** The model, and under it the key used or what went wrong. */
export function CallSummary(props: { log: UsageLog }) {
  const { t } = useTranslation()
  const { sensitiveVisible } = useUsageLogsContext()
  const ownGroup = useAuthStore((state) => state.auth.user?.group)
  const { log } = props
  const other = parseLogOther(log.other)
  const typeLabel = t(getLogTypeConfig(log.type, other).label)

  const failed = log.type === LOG_TYPE_ENUM.ERROR || other?.empty_failure
  const reason = failed ? (renderLogContent(other, t) ?? log.content) : ''
  // Your own group is the normal case and not worth repeating on every line.
  const group = log.group !== ownGroup ? log.group : ''
  const origin = [logTokenName(log, t), group]
    .filter(Boolean)
    .map((name) => (sensitiveVisible ? name : '••••'))
    .join(' · ')

  return (
    <div className='min-w-0'>
      <p
        className='portal-log-model truncate leading-snug'
        title={log.model_name}
      >
        {log.model_name}
      </p>
      <p className='portal-log-origin text-muted-foreground mt-0.5 truncate'>
        {failed && (
          <span className='text-destructive' title={reason}>
            {[typeLabel, reason].filter(Boolean).join(' · ')}
          </span>
        )}
        {!failed && log.type !== LOG_TYPE_ENUM.CONSUME && (
          <span className='text-info'>{typeLabel} · </span>
        )}
        {!failed && origin}
      </p>
    </div>
  )
}
