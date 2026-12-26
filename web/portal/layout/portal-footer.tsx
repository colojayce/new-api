import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { cn } from '@/lib/utils'
import { PORTAL_SOURCE_URL } from '~/lib/source-url'

import { ABOUT_PATH } from './navigation'

type PortalFooterProps = {
  sourceUrl?: string
  /** Only where the About page is one step away, as on the home page. */
  withoutAbout?: boolean
  className?: string
}

const linkClassName = 'hover:text-foreground underline-offset-4 hover:underline'

/**
 * For pages without the sidebar. The notices NOTICE asks for are on the About
 * page, so the sign-in page and the menu have to keep their link to it.
 */
export function PortalFooter(props: PortalFooterProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const sourceUrl = props.sourceUrl ?? PORTAL_SOURCE_URL

  return (
    <footer
      className={cn(
        'text-muted-foreground flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-center text-xs',
        props.className
      )}
    >
      {!props.withoutAbout && (
        <a href={ABOUT_PATH} className={linkClassName}>
          {t('About')}
        </a>
      )}
      {status?.user_agreement_enabled && (
        <a href='/user-agreement' className={linkClassName}>
          {t('User Agreement')}
        </a>
      )}
      {status?.privacy_policy_enabled && (
        <a href='/privacy-policy' className={linkClassName}>
          {t('Privacy Policy')}
        </a>
      )}
      {sourceUrl && (
        <a
          href={sourceUrl}
          target='_blank'
          rel='noopener noreferrer'
          className={linkClassName}
        >
          {t('Source code')}
        </a>
      )}
    </footer>
  )
}
