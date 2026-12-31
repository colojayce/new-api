import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  formatQuota,
  formatTimestampToDate,
  parseQuotaFromDollars,
  quotaUnitsToEditableAmount,
} from '@/lib/format'

import { addReward, REWARDS_QUERY_KEY, type Inviter } from './rewards-api'

type ReviewDialogProps = {
  inviter: Inviter
  percent: number
  onClose: () => void
}

export function ReviewDialog(props: ReviewDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { inviter } = props
  const [chosen, setChosen] = useState(
    () => new Set(inviter.pending.map((one) => one.id))
  )
  // Follows the chosen codes until it is typed over.
  const [typed, setTyped] = useState<string | null>(null)

  const redeemed = inviter.pending
    .filter((one) => chosen.has(one.id))
    .reduce((sum, one) => sum + one.amount, 0)
  const suggested = quotaUnitsToEditableAmount(
    Math.floor((redeemed * props.percent) / 100)
  )
  const amount = parseQuotaFromDollars(Number(typed ?? suggested))

  const decide = useMutation({
    mutationFn: (reward: number) =>
      addReward({
        inviter_id: inviter.id,
        redemptions: [...chosen],
        amount: reward,
      }),
    onSuccess: (_data, reward) =>
      toast.success(
        reward > 0
          ? t('{{amount}} added to the balance of {{name}}', {
              amount: formatQuota(reward),
              name: inviter.username,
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
      title={t('Reward {{name}}', { name: inviter.username })}
      description={t(
        'Codes redeemed by the people they invited. Untick what you want to decide on later.'
      )}
      contentClassName='sm:max-w-lg'
      footer={
        <>
          <Button
            variant='outline'
            disabled={decide.isPending || chosen.size === 0}
            onClick={() => decide.mutate(0)}
          >
            {t('No reward')}
          </Button>
          <Button
            type='submit'
            form='review-reward'
            disabled={decide.isPending || amount <= 0 || amount > redeemed}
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
        <ul className='max-h-72 divide-y overflow-y-auto rounded-lg border'>
          {inviter.pending.map((one) => (
            <li key={one.id}>
              <Label className='flex items-center gap-3 px-3 py-2.5 font-normal'>
                <Checkbox
                  checked={chosen.has(one.id)}
                  onCheckedChange={(on) => {
                    const next = new Set(chosen)
                    if (on) next.add(one.id)
                    else next.delete(one.id)
                    setChosen(next)
                  }}
                />
                <span className='grid min-w-0 flex-1 gap-0.5'>
                  <span className='truncate font-medium'>{one.username}</span>
                  <span className='text-muted-foreground truncate text-xs'>
                    {formatTimestampToDate(one.redeemed_at)}
                    {one.name && ` · ${one.name}`}
                  </span>
                </span>
                <span className='tabular-nums'>{formatQuota(one.amount)}</span>
              </Label>
            </li>
          ))}
        </ul>
        <div className='grid gap-2'>
          <Label htmlFor='reward-amount'>{t('Reward')}</Label>
          <Input
            id='reward-amount'
            type='number'
            min={0}
            step='any'
            required
            value={typed ?? String(suggested)}
            onChange={(event) => setTyped(event.target.value)}
            aria-describedby='reward-amount-hint'
          />
          <p id='reward-amount-hint' className='text-muted-foreground text-xs'>
            {t(
              '{{percent}}% of {{amount}} is filled in. It cannot be more than what was redeemed.',
              { percent: props.percent, amount: formatQuota(redeemed) }
            )}
          </p>
        </div>
      </form>
    </Dialog>
  )
}
