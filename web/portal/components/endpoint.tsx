import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { cn } from '@/lib/utils'

export function Endpoint(props: {
  label: string
  value: string
  labelClassName?: string
}) {
  const { t } = useTranslation()

  return (
    <div className='grid gap-1.5'>
      <span
        className={cn('text-muted-foreground text-sm', props.labelClassName)}
      >
        {props.label}
      </span>
      <span className='portal-well flex min-w-0 items-center justify-between gap-2 rounded-lg py-1.5 pr-1.5 pl-3.5'>
        <code className='min-w-0 truncate font-mono text-sm'>
          {props.value}
        </code>
        <CopyButton
          value={props.value}
          aria-label={t('Copy {{name}}', { name: props.label })}
        />
      </span>
    </div>
  )
}
