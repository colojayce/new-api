import { Link, useLocation } from '@tanstack/react-router'
import { House } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '@/components/language-switcher'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { PORTAL_LANGUAGES } from '~/i18n/portal-languages'

import { Announcements } from './announcements'
import { PORTAL_NAV_GROUPS } from './navigation'

const firstSegment = (path: string) => path.split('/')[1]

export function Topbar() {
  const { t } = useTranslation()
  const pathname = useLocation({ select: (location) => location.pathname })
  const group = PORTAL_NAV_GROUPS.find((candidate) =>
    candidate.items.some(
      (item) => firstSegment(item.url) === firstSegment(pathname)
    )
  )
  const page = group?.items.find(
    (item) => firstSegment(item.url) === firstSegment(pathname)
  )

  return (
    <header className='portal-topbar flex h-15 shrink-0 items-center justify-between gap-3 border-b px-3 sm:px-6'>
      <div className='flex min-w-0 items-center gap-2'>
        <SidebarTrigger
          aria-label={t('Open navigation')}
          className='md:hidden'
        />
        <nav aria-label={t('Breadcrumb')}>
          <ol className='text-muted-foreground flex items-center gap-2.5 text-sm'>
            <li className='max-sm:hidden'>
              <Link
                to='/dashboard/$section'
                params={{ section: 'overview' }}
                aria-label={t('Overview')}
                className='hover:text-foreground flex rounded p-1'
              >
                <House aria-hidden='true' className='size-4' />
              </Link>
            </li>
            {group && page && (
              <>
                <li className='max-sm:hidden'>{t(group.titleKey)}</li>
                <li aria-hidden='true' className='max-sm:hidden'>
                  /
                </li>
                <li aria-current='page' className='text-foreground font-medium'>
                  {t(page.titleKey)}
                </li>
              </>
            )}
          </ol>
        </nav>
      </div>
      <div className='flex items-center gap-1'>
        <LanguageSwitcher languages={PORTAL_LANGUAGES} />
        <Announcements />
      </div>
    </header>
  )
}
