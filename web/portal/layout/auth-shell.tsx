import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { PortalBrand } from './portal-brand'
import { PortalFooter } from './portal-footer'

type AuthShellProps = {
  title: string
  description: string
  children: ReactNode
}

export function AuthShell(props: AuthShellProps) {
  return (
    <div className='portal-auth flex min-h-svh flex-col px-4'>
      <main className='mx-auto flex w-full max-w-[27.5rem] flex-1 flex-col justify-center py-12'>
        <section className='portal-pane p-6 sm:p-10'>
          <Link to='/' className='mb-8 inline-flex rounded-lg'>
            <PortalBrand />
          </Link>
          <h1 className='text-[1.75rem] leading-tight font-semibold'>
            {props.title}
          </h1>
          <p className='text-muted-foreground mt-2 mb-7 text-sm'>
            {props.description}
          </p>
          {props.children}
        </section>
      </main>
      <PortalFooter className='py-5' />
    </div>
  )
}
