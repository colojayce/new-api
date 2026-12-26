import type { ReactNode } from 'react'

import { AuthShell } from '~/layout/auth-shell'

/** A whole-page message: something is missing or went wrong. */
export function MessagePage(props: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <AuthShell title={props.title} description={props.description}>
      <div className='flex flex-wrap gap-3'>{props.children}</div>
    </AuthShell>
  )
}
