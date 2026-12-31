import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { UsersRound } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatQuota } from '@/lib/format'

import { ReviewDialog } from './review-dialog'
import { RewardHistory } from './reward-history'
import {
  getRewards,
  REWARDS_QUERY_KEY,
  setRewardPercent,
  type Inviter,
} from './rewards-api'

const totalOf = (inviter: Inviter): number =>
  inviter.pending.reduce((sum, one) => sum + one.amount, 0)

/** What invited people redeemed, for administrators to reward by hand. */
export function Rewards() {
  const { t } = useTranslation()
  const [reviewing, setReviewing] = useState<Inviter | null>(null)
  const { data, isPending, refetch } = useQuery({
    queryKey: REWARDS_QUERY_KEY,
    queryFn: getRewards,
    meta: { errorToast: false },
  })

  if (isPending) return <LoadingState />
  if (!data) {
    return (
      <ErrorState
        title={t('Rewards could not be loaded')}
        description={t('This page only works on the administration address.')}
        onRetry={() => void refetch()}
      />
    )
  }

  return (
    <div className='grid min-w-0 gap-4'>
      <Card>
        <CardContent>
          <PercentForm key={data.percent} percent={data.percent} />
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          {data.inviters.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Inviter')}</TableHead>
                  <TableHead>{t('People invited')}</TableHead>
                  <TableHead>{t('They redeemed')}</TableHead>
                  <TableHead>{t('Rewarded')}</TableHead>
                  <TableHead>{t('To review')}</TableHead>
                  <TableHead className='w-0' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.inviters.map((inviter) => (
                  <TableRow key={inviter.id}>
                    <TableCell className='font-medium'>
                      {inviter.username}{' '}
                      <span className='text-muted-foreground text-xs font-normal'>
                        ID {inviter.id}
                      </span>
                      {!inviter.active && (
                        <Badge variant='secondary' className='ml-2'>
                          {t('Disabled')}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className='tabular-nums'>
                      {inviter.invited}
                    </TableCell>
                    <TableCell className='tabular-nums'>
                      {formatQuota(inviter.redeemed)}
                    </TableCell>
                    <TableCell className='tabular-nums'>
                      {formatQuota(inviter.rewarded)}
                    </TableCell>
                    <TableCell className='tabular-nums'>
                      {inviter.pending.length > 0
                        ? t('{{amount}} in {{count}} codes', {
                            amount: formatQuota(totalOf(inviter)),
                            count: inviter.pending.length,
                          })
                        : '—'}
                    </TableCell>
                    <TableCell>
                      {inviter.pending.length > 0 && (
                        <Button
                          size='sm'
                          aria-label={`${t('Review')}: ${inviter.username}`}
                          onClick={() => setReviewing(inviter)}
                        >
                          {t('Review')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={UsersRound}
              title={t('Nobody has invited anyone yet')}
              description={t(
                'People find their own code under Invite friends in the portal.'
              )}
            />
          )}
        </CardContent>
      </Card>
      {data.rewards.length > 0 && (
        <Card>
          <CardContent>
            <h2 className='mb-3 font-semibold'>{t('History')}</h2>
            <RewardHistory rewards={data.rewards} />
          </CardContent>
        </Card>
      )}
      {reviewing && (
        <ReviewDialog
          inviter={reviewing}
          percent={data.percent}
          onClose={() => setReviewing(null)}
        />
      )}
    </div>
  )
}

function PercentForm(props: { percent: number }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [percent, setPercent] = useState(String(props.percent))
  const save = useMutation({
    mutationFn: setRewardPercent,
    onSuccess: () => toast.success(t('Saved')),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY }),
  })

  return (
    <form
      className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3'
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate(Number(percent))
      }}
    >
      <div className='grid gap-1'>
        <Label htmlFor='reward-percent'>{t('Suggested reward (%)')}</Label>
        <p id='reward-percent-hint' className='text-muted-foreground text-sm'>
          {t(
            'Only fills in the amount when you review. Nothing is added by itself.'
          )}
        </p>
      </div>
      <div className='flex items-center gap-2'>
        <Input
          id='reward-percent'
          type='number'
          min={0}
          max={100}
          step={0.01}
          required
          className='w-24'
          aria-describedby='reward-percent-hint'
          value={percent}
          onChange={(event) => setPercent(event.target.value)}
        />
        <Button
          type='submit'
          variant='outline'
          disabled={save.isPending || Number(percent) === props.percent}
        >
          {t('Save')}
        </Button>
      </div>
    </form>
  )
}
