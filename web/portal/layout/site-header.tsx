import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '@/components/language-switcher'
import { cn } from '@/lib/utils'
import { LinkButton } from '~/components/link-button'
import { PORTAL_LANGUAGES } from '~/i18n/portal-languages'
import { useSignUpOpen } from '~/lib/use-sign-up-open'

import { GUIDE_PATH } from './navigation'
import { PortalBrand } from './portal-brand'

const SITE_PAGES = [
  { to: '/', titleKey: 'Home' },
  { to: '/pricing', titleKey: 'Model Square' },
  { to: GUIDE_PATH, titleKey: 'Docs' },
]

type SiteHeaderProps = {
  /** Where the page itself offers signing in, as the home page does. */
  withoutAccount?: boolean
  className?: string
}

/** The top of every page outside the console, with the pages open to all. */
export function SiteHeader(props: SiteHeaderProps) {
  const { t } = useTranslation()
  const signUpOpen = useSignUpOpen()

  return (
    <header
      className={cn(
        'grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 py-3.5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]',
        props.className
      )}
    >
      <Link
        to='/'
        title={t('Home')}
        className='min-w-0 justify-self-start rounded-lg'
      >
        <PortalBrand />
      </Link>
      {/* On phones the pages take a row of their own. */}
      <nav
        aria-label={t('Site')}
        className='portal-site-nav justify-self-center max-md:order-last max-md:col-span-2'
      >
        {SITE_PAGES.map((page) => (
          <Link
            key={page.to}
            to={page.to}
            // Every address starts with the home page's.
            activeOptions={{ exact: page.to === '/', includeSearch: false }}
          >
            {t(page.titleKey)}
          </Link>
        ))}
      </nav>
      <div className='flex shrink-0 items-center gap-2 justify-self-end'>
        <LanguageSwitcher languages={PORTAL_LANGUAGES} />
        {!props.withoutAccount && (
          <LinkButton
            to='/sign-in'
            variant={signUpOpen ? 'outline' : 'default'}
            className='h-9 px-4'
          >
            {t('Sign in')}
          </LinkButton>
        )}
        {!props.withoutAccount && signUpOpen && (
          <LinkButton to='/sign-up' className='h-9 px-4'>
            {t('Create account')}
          </LinkButton>
        )}
      </div>
    </header>
  )
}
