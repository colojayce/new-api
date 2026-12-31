import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  formatQuota,
  formatTimestampToDate,
  parseQuotaFromDollars,
  quotaUnitsToEditableAmount,
} from '@/lib/format'

import { Person } from './person'
import { addReward, REWARDS_QUERY_KEY, type Redemption } from './rewards-api'

type ReviewDialogProps = {
  redemption: Redemption
  percent: number
  onClose: () => void
}

export function ReviewDialog(props: ReviewDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { redemption } = props
  const [typed, setTyped] = useState(() =>
    String(
      quotaUnitsToEditableAmount(
        Math.floor((redemption.amount * props.percent) / 100)
      )
    )
  )
  const amount = parseQuotaFromDollars(Number(typed))

  const decide = useMutation({
    mutationFn: (reward: number) =>
      addReward({ redemption_id: redemption.id, amount: reward }),
    onSuccess: (_data, reward) =>
      toast.success(
        reward > 0
          ? t('{{amount}} added to the balance of {{name}}', {
              amount: formatQuota(reward),
              name: redemption.inviter_username,
            })
          : t('Marked as not rewarded')
      ),
    onSettled: () => {
      // Also after a failure: what was decided is only known to the server.
      props.onClose()
      return queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY })
    },
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && !decide.isPending && props.onClose()}
      title={t('Review the reward')}
      contentClassName='sm:max-w-md'
      footer={
        <>
          <Button
            variant='outline'
            disabled={decide.isPending}
            onClick={() => decide.mutate(0)}
          >
            {t('No reward')}
          </Button>
          <Button
            type='submit'
            form='review-reward'
            disabled={
              decide.isPending || amount <= 0 || amount > redemption.amount
            }
          >
            {t('Add {{amount}} to the balance', {
              amount: formatQuota(amount),
            })}
          </Button>
        </>
      }
    >
      <form
        id='review-reward'
        className='grid gap-4'
        onSubmit={(event) => {
          event.preventDefault()
          decide.mutate(amount)
        }}
      >
        <dl className='[&_dt]:text-muted-foreground grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm'>
          <dt>{t('Inviter')}</dt>
          <dd>
            <Person
              name={redemption.inviter_username}
              id={redemption.inviter_id}
            />
          </dd>
          <dt>{t('Invited person')}</dt>
          <dd>
            <Person name={redemption.username} id={redemption.user_id} />
          </dd>
          <dt>{t('Redeemed')}</dt>
          <dd className='break-words'>
            {formatQuota(redemption.amount)}
            <span className='text-muted-foreground'>
              {redemption.name && ` · ${redemption.name}`}
              {` · ${formatTimestampToDate(redemption.redeemed_at)}`}
            </span>
          </dd>
        </dl>
        <div className='grid gap-2'>
          <Label htmlFor='reward-amount'>{t('Reward')}</Label>
          <Input
            id='reward-amount'
            type='number'
            min={0}
            step='any'
            required
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            aria-describedby='reward-amount-hint'
          />
          <p id='reward-amount-hint' className='text-muted-foreground text-xs'>
            {t(
              '{{percent}}% of {{amount}} is filled in. It cannot be more than what was redeemed.',
              {
                percent: props.percent,
                amount: formatQuota(redemption.amount),
              }
            )}
          </p>
        </div>
      </form>
    </Dialog>
  )
}
