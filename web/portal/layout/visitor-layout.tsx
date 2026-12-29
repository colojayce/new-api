import type { ReactNode } from 'react'

import { SkipToMain } from '@/components/skip-to-main'

import { SiteHeader } from './site-header'

/** For pages visitors may read. The menu only holds pages for accounts. */
export function VisitorLayout(props: { children: ReactNode }) {
  return (
    <div className='portal-app'>
      <SkipToMain />
      <div className='portal-visitor flex h-svh flex-col overflow-hidden'>
        <SiteHeader className='portal-topbar border-b px-3' />
        <div id='content' className='flex min-h-0 flex-1 flex-col'>
          {props.children}
        </div>
      </div>
    </div>
  )
}
