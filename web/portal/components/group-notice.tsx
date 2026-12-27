import { Megaphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Alert } from '@/components/ui/alert'
import { translateServerText } from '@/lib/server-error-message'

type GroupNoticeProps = {
  groups: string[]
  /** Group name to description, as the pricing endpoint sends it. */
  descriptions: Record<string, unknown>
}

/** What administrators wrote about these groups. Nothing when they did not. */
export function GroupNotice(props: GroupNoticeProps) {
  const { t } = useTranslation()
  const notes = props.groups.flatMap((group) => {
    const text = props.descriptions[group]
    // "User group" is the server's filler for the viewer's own group.
    if (typeof text !== 'string' || !text.trim() || text === 'User group') {
      return []
    }
    return [{ group, text: translateServerText(t, text.trim()) }]
  })
  if (notes.length === 0) return null

  return (
    <Alert
      role='note'
      aria-label={t('About the groups')}
      className='border-ring/35 bg-ring/10 gap-x-3 px-4 py-3'
    >
      <Megaphone aria-hidden='true' className='text-ring!' />
      <dl className='grid min-w-0 gap-2.5'>
        {notes.map((note) => (
          <div key={note.group} className='flex flex-wrap gap-x-3 gap-y-0.5'>
            <dt className='font-semibold [overflow-wrap:anywhere]'>
              {note.group}
            </dt>
            <dd className='text-foreground/85 min-w-0 [overflow-wrap:anywhere] whitespace-pre-line'>
              {note.text}
            </dd>
          </div>
        ))}
      </dl>
    </Alert>
  )
}
