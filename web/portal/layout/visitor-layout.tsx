import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { SkipToMain } from '@/components/skip-to-main'
import { LinkButton } from '~/components/link-button'
import { useSignUpOpen } from '~/lib/use-sign-up-open'

import { PortalBrand } from './portal-brand'

/** For pages visitors may read. The menu only holds pages for accounts. */
export function VisitorLayout(props: { children: ReactNode }) {
  const { t } = useTranslation()
  const signUpOpen = useSignUpOpen()

  return (
    <div className='portal-app'>
      <SkipToMain />
      <div className='portal-visitor flex h-svh flex-col overflow-hidden'>
        <header className='portal-topbar flex h-18 shrink-0 items-center justify-between gap-3 border-b px-3 sm:px-6'>
          <Link to='/' title={t('Home')} className='min-w-0 rounded-lg'>
            <PortalBrand />
          </Link>
          <div className='flex shrink-0 items-center gap-2'>
            <LinkButton
              to='/sign-in'
              variant={signUpOpen ? 'outline' : 'default'}
              className='h-9 px-4'
            >
              {t('Sign in')}
            </LinkButton>
            {signUpOpen && (
              <LinkButton to='/sign-up' className='h-9 px-4'>
                {t('Create account')}
              </LinkButton>
            )}
          </div>
        </header>
        <div id='content' className='flex min-h-0 flex-1 flex-col'>
          {props.children}
        </div>
      </div>
    </div>
  )
}
