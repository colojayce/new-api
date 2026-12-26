import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type PanelProps = {
  icon: LucideIcon
  title: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function Panel(props: PanelProps) {
  const Icon = props.icon

  return (
    <section
      className={cn('portal-panel flex min-w-0 flex-col', props.className)}
    >
      <header className='flex h-14 shrink-0 items-center gap-2.5 border-b px-5'>
        <Icon aria-hidden='true' className='text-ring size-4.5 shrink-0' />
        <h3 className='min-w-0 flex-1 truncate font-semibold'>{props.title}</h3>
        {props.action}
      </header>
      <div className='min-h-0 flex-1 p-5'>{props.children}</div>
    </section>
  )
}
