import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  Boxes,
  KeyRound,
  LayoutDashboard,
  LogIn,
  MessagesSquare,
  ScrollText,
  UserPlus,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { getModuleAccessFromStatus } from '@/lib/nav-modules'
import { statusQueryOptions } from '@/lib/status-query'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { Endpoint } from '~/components/endpoint'
import { EntryMap } from '~/components/entry-map'
import { HomeModels } from '~/components/home-models'
import { LinkButton } from '~/components/link-button'
import { GUIDE_PATH } from '~/layout/navigation'
import { PortalBrand } from '~/layout/portal-brand'
import { PortalFooter } from '~/layout/portal-footer'
import { useServerAddress } from '~/lib/use-server-address'
import { useSignUpOpen } from '~/lib/use-sign-up-open'

const ENTRIES = [
  {
    to: '/pricing',
    icon: Boxes,
    color: '#62d9ae',
    titleKey: 'Models',
    hintKey: 'See what you can use and what it costs',
  },
  {
    to: '/keys',
    icon: KeyRound,
    color: '#a99cff',
    titleKey: 'API Keys',
    hintKey: 'Create, limit and revoke your keys',
  },
  {
    to: '/playground',
    icon: MessagesSquare,
    color: '#f08db8',
    titleKey: 'Playground',
    hintKey: 'Try a model in the browser',
  },
  {
    to: '/usage-logs/common',
    icon: ScrollText,
    color: '#5cc8e8',
    titleKey: 'Usage Logs',
    hintKey: 'See every call and what it cost',
  },
  {
    to: GUIDE_PATH,
    icon: BookOpen,
    color: '#f0bd62',
    titleKey: 'Integration guide',
    hintKey: 'Copy the settings for your client',
  },
]

/** Open to visitors, so the API address waits for sign-in. */
export function HomePage() {
  const { t } = useTranslation()
  const signedIn = useAuthStore((state) => Boolean(state.auth.user))
  const address = useServerAddress()
  const signUpOpen = useSignUpOpen()
  // The answer itself, not the copy `useStatus` starts from: asking for models
  // a visitor may not see sends them to the sign-in page.
  const { data: status } = useQuery(statusQueryOptions)
  const models = status && getModuleAccessFromStatus(status, 'pricing')
  const showModels = models?.enabled && (signedIn || !models.requireAuth)

  return (
    <div className='portal-app mx-auto flex min-h-svh w-full max-w-6xl flex-col px-4 sm:px-8'>
      <header className='flex h-18 shrink-0 items-center'>
        <PortalBrand />
      </header>
      <main className='flex flex-1 flex-col'>
        {/* The models show at the bottom edge, so it is clear there is more. */}
        <div
          className={cn(
            'grid flex-1 items-center gap-12 py-8 lg:grid-cols-2',
            showModels && 'lg:min-h-[calc(100svh-13rem)] lg:flex-none'
          )}
        >
          <div>
            <h1 className='text-4xl leading-[1.2] font-semibold sm:text-5xl sm:leading-[1.2] xl:text-6xl xl:leading-[1.2]'>
              <span className='block'>{t('One key,')}</span>
              <span className='block'>{t('every model')}</span>
            </h1>
            <p className='text-muted-foreground mt-5 max-w-md text-base leading-relaxed'>
              {t(
                'Create a key, point your client at this address and start calling.'
              )}
            </p>
            {signedIn && (
              <div className='mt-7 max-w-md'>
                <Endpoint
                  label={t('OpenAI-compatible clients')}
                  value={`${address}/v1`}
                />
              </div>
            )}
            <div className='mt-7 flex flex-wrap gap-3'>
              {signedIn ? (
                <LinkButton to='/dashboard/overview' className='h-11 px-6'>
                  <LayoutDashboard />
                  {t('Console')}
                </LinkButton>
              ) : (
                <LinkButton to='/sign-in' className='h-11 px-6'>
                  <LogIn />
                  {t('Sign in')}
                </LinkButton>
              )}
              {!signedIn && signUpOpen && (
                <LinkButton
                  to='/sign-up'
                  variant='outline'
                  className='h-11 px-6'
                >
                  <UserPlus />
                  {t('Create account')}
                </LinkButton>
              )}
            </div>
          </div>
          <EntryMap
            label={t('Workspace')}
            entries={ENTRIES.map((entry) => ({
              to: entry.to,
              icon: entry.icon,
              color: entry.color,
              title: t(entry.titleKey),
              hint: t(entry.hintKey),
            }))}
          />
        </div>
        {showModels && <HomeModels />}
      </main>
      <PortalFooter withoutAbout className='py-5' />
    </div>
  )
}
