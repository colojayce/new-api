import { useQuery } from '@tanstack/react-query'
import { Gift, Link2, UsersRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { SectionPageLayout } from '@/components/layout'
import { api } from '@/lib/api'
import { formatQuota } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { Endpoint } from '~/components/endpoint'
import { Panel } from '~/components/panel'
import { inviteLink } from '~/lib/invite-code'
import { Stat } from '~/pages/overview/stat'

type Referral = { code: string; invited: number; rewarded: number }

/** People's own code to pass on, and what came of it. */
export function ReferralPage() {
  const { t } = useTranslation()
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['portal', 'referral'],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data?: Referral }>(
        '/api/portal/referral'
      )
      return requireServerSuccess(data).data
    },
    meta: { errorToast: false },
  })

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('Invite friends')}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        {isError ? (
          <ErrorState
            title={t('Your invitations could not be loaded')}
            onRetry={() => void refetch()}
          />
        ) : (
          <div className='grid w-full gap-4'>
            <dl className='grid gap-4 sm:grid-cols-2'>
              <Stat
                lead
                icon={UsersRound}
                label={t('People invited')}
                value={String(data?.invited ?? 0)}
                loading={isPending}
              />
              <Stat
                icon={Gift}
                label={t('Rewards received')}
                value={formatQuota(data?.rewarded ?? 0)}
                loading={isPending}
              />
            </dl>
            <Panel icon={Link2} title={t('Your invitation')}>
              {data && (
                <div className='grid gap-4'>
                  <Endpoint label={t('Invitation code')} value={data.code} />
                  <Endpoint
                    label={t('Invitation link')}
                    value={inviteLink(window.location.origin, data.code)}
                  />
                  <p className='text-muted-foreground text-sm'>
                    {t(
                      'Friends enter the code when they create an account. After they redeem a code, we review the reward by hand and add it to your balance.'
                    )}
                  </p>
                </div>
              )}
            </Panel>
          </div>
        )}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
