import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '@/components/language-switcher'
import { buttonVariants } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PORTAL_LANGUAGES } from '~/i18n/portal-languages'
import { PortalBrand } from '~/layout/portal-brand'

import { Invitations } from './invitations'
import { Rewards } from './rewards'

/** For administrators. nginx offers it only on the administration address. */
export function InvitesPage() {
  const { t } = useTranslation()

  return (
    <div className='portal-app mx-auto flex min-h-svh w-full max-w-5xl flex-col px-4 pb-12 sm:px-8'>
      <header className='flex h-18 shrink-0 items-center justify-between gap-3'>
        <PortalBrand />
        <div className='flex shrink-0 items-center gap-2'>
          <LanguageSwitcher languages={PORTAL_LANGUAGES} />
          {/* Not a route of this app: the original interface is at "/" here. */}
          <a
            href='/'
            data-slot='button'
            className={buttonVariants({ variant: 'outline' })}
          >
            <ArrowLeft aria-hidden='true' />
            {t('Back to administration')}
          </a>
        </div>
      </header>
      <main>
        <h1 className='my-6 text-2xl font-semibold'>{t('Invitations')}</h1>
        <Tabs defaultValue='sign-up' className='gap-4'>
          <TabsList>
            <TabsTrigger value='sign-up'>{t('Who may sign up')}</TabsTrigger>
            <TabsTrigger value='rewards'>{t('Referral rewards')}</TabsTrigger>
          </TabsList>
          <TabsContent value='sign-up'>
            <Invitations />
          </TabsContent>
          <TabsContent value='rewards'>
            <Rewards />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
