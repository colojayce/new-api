import { useQuery } from '@tanstack/react-query'
import { History, Ticket, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { getUserProfile } from '@/features/profile/api'
import { formatQuota } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { Panel } from '~/components/panel'
import { Stat } from '~/pages/overview/stat'

import { BalanceHistory } from './balance-history'
import { RedeemForm } from './redeem-form'

export function BalancePage() {
  const { t } = useTranslation()
  const profileQuery = useQuery({
    queryKey: ['portal', 'profile'],
    queryFn: async () => requireServerSuccess(await getUserProfile()),
  })
  const profile = profileQuery.data?.data
  const value = (quota?: number) =>
    profileQuery.isError ? '—' : formatQuota(quota ?? 0)

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('Quota')}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className='grid w-full gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]'>
          <dl className='grid'>
            <Stat
              lead
              icon={Wallet}
              label={t('Remaining balance')}
              value={value(profile?.quota)}
              note={t('{{amount}} used in total', {
                amount: value(profile?.used_quota),
              })}
              loading={profileQuery.isPending}
            />
          </dl>
          <Panel icon={Ticket} title={t('Redeem a code')}>
            <RedeemForm />
          </Panel>
          <Panel
            icon={History}
            title={t('Balance changes')}
            className='lg:col-span-2'
          >
            <BalanceHistory />
          </Panel>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
