import { Code, Scale } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { useStatus } from '@/hooks/use-status'
import { useAuthStore } from '@/stores/auth-store'
import { LinkButton } from '~/components/link-button'
import { Panel } from '~/components/panel'
import { PortalBrand } from '~/layout/portal-brand'
import { PortalLayout } from '~/layout/portal-layout'
import { PORTAL_SOURCE_URL } from '~/lib/source-url'

const ORIGINAL_PROJECT_URL = 'https://github.com/QuantumNous/new-api'
const LICENSE_URL = 'https://www.gnu.org/licenses/agpl-3.0.html'

export function AboutPage() {
  const { t } = useTranslation()
  const signedIn = useAuthStore((state) => Boolean(state.auth.user))

  if (signedIn) {
    return (
      <PortalLayout>
        <SectionPageLayout>
          <SectionPageLayout.Title>{t('About')}</SectionPageLayout.Title>
          <SectionPageLayout.Content>
            <AboutNotices />
          </SectionPageLayout.Content>
        </SectionPageLayout>
      </PortalLayout>
    )
  }

  return (
    <div className='portal-app mx-auto flex min-h-svh w-full max-w-3xl flex-col px-4 py-8'>
      <PortalBrand className='mb-8' />
      <main className='flex-1'>
        <h1 className='mb-6 text-2xl font-semibold tracking-tight'>
          {t('About')}
        </h1>
        <AboutNotices />
        <LinkButton to='/' variant='outline' className='mt-6 h-10 px-5'>
          {t('Back to home')}
        </LinkButton>
      </main>
    </div>
  )
}

export function AboutNotices(props: { sourceUrl?: string }) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const sourceUrl = props.sourceUrl ?? PORTAL_SOURCE_URL

  return (
    <div className='grid max-w-3xl gap-4'>
      <Panel icon={Code} title={t('Open source')}>
        <p className='mb-5 text-sm leading-relaxed'>
          {t('This portal is a modified version of New API.')}
        </p>
        {/* Required verbatim by NOTICE (AGPLv3 section 7b); not translated. */}
        <p className='mb-5 text-sm leading-relaxed font-medium'>
          Frontend design and development by New API contributors.
        </p>
        <dl className='divide-y border-t text-sm'>
          <Entry label={t('Original project')}>
            <ExternalLink href={ORIGINAL_PROJECT_URL} />
          </Entry>
          <Entry label={t('License')}>
            <ExternalLink href={LICENSE_URL}>GNU AGPL v3.0</ExternalLink>
          </Entry>
          {sourceUrl && (
            <Entry label={t('Source code of this portal')}>
              <ExternalLink href={sourceUrl} />
            </Entry>
          )}
        </dl>
      </Panel>
      {(status?.user_agreement_enabled || status?.privacy_policy_enabled) && (
        <Panel icon={Scale} title={t('Terms and privacy')}>
          <div className='flex flex-wrap gap-x-6 gap-y-2 text-sm'>
            {status.user_agreement_enabled && (
              <a href='/user-agreement' className='portal-about-link'>
                {t('User Agreement')}
              </a>
            )}
            {status.privacy_policy_enabled && (
              <a href='/privacy-policy' className='portal-about-link'>
                {t('Privacy Policy')}
              </a>
            )}
          </div>
        </Panel>
      )}
    </div>
  )
}

function Entry(props: { label: string; children: ReactNode }) {
  return (
    <div className='flex flex-col gap-x-6 gap-y-1 py-3.5 last:pb-0 sm:flex-row'>
      <dt className='text-muted-foreground shrink-0 sm:w-36'>{props.label}</dt>
      <dd className='min-w-0'>{props.children}</dd>
    </div>
  )
}

function ExternalLink(props: { href: string; children?: ReactNode }) {
  return (
    <a
      href={props.href}
      target='_blank'
      rel='noopener noreferrer'
      className='portal-about-link'
    >
      {props.children ?? props.href}
    </a>
  )
}
