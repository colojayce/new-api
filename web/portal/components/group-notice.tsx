import { Megaphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Alert } from '@/components/ui/alert'
import { translateServerText } from '@/lib/server-error-message'

type GroupNoticeProps = {
  group: string
  /** Group name to description, as the pricing endpoint sends it. */
  descriptions: Record<string, unknown>
}

/** What administrators wrote about this group. Nothing when they did not. */
export function GroupNotice(props: GroupNoticeProps) {
  const { t } = useTranslation()
  const text = props.descriptions[props.group]
  // "User group" is the server's filler for the viewer's own group.
  if (typeof text !== 'string' || !text.trim() || text === 'User group') {
    return null
  }

  return (
    <Alert
      role='note'
      aria-label={t('About the groups')}
      className='border-ring/35 bg-ring/10 gap-x-3 px-4 py-3'
    >
      <Megaphone aria-hidden='true' className='text-ring!' />
      <div className='flex min-w-0 flex-wrap gap-x-3 gap-y-0.5'>
        <span className='font-semibold [overflow-wrap:anywhere]'>
          {props.group}
        </span>
        <span className='text-foreground/85 min-w-0 [overflow-wrap:anywhere] whitespace-pre-line'>
          {translateServerText(t, text.trim())}
        </span>
      </div>
    </Alert>
  )
}
