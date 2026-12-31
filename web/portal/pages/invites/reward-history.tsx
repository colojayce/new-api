import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatQuota, formatTimestampToDate } from '@/lib/format'

import { Person } from './person'
import { REWARDS_QUERY_KEY, settleReward, type Reward } from './rewards-api'

export function RewardHistory(props: { rewards: Reward[] }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const settle = useMutation({
    mutationFn: settleReward,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: REWARDS_QUERY_KEY }),
  })

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('Time')}</TableHead>
          <TableHead>{t('Inviter')}</TableHead>
          <TableHead>{t('Invited person')}</TableHead>
          <TableHead>{t('Redeemed')}</TableHead>
          <TableHead>{t('Reward')}</TableHead>
          <TableHead className='w-0' />
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.rewards.map((reward) => (
          <TableRow key={reward.id}>
            <TableCell className='text-muted-foreground tabular-nums'>
              {formatTimestampToDate(
                Date.parse(reward.created_at),
                'milliseconds'
              )}
            </TableCell>
            <TableCell>
              <Person name={reward.inviter_username} id={reward.inviter_id} />
            </TableCell>
            <TableCell>
              <Person name={reward.username} id={reward.user_id} />
            </TableCell>
            <TableCell className='tabular-nums'>
              {formatQuota(reward.redeemed)}
            </TableCell>
            <TableCell className='tabular-nums'>
              {reward.status === 'declined' ? (
                <Badge variant='secondary'>{t('No reward')}</Badge>
              ) : (
                formatQuota(reward.amount)
              )}
              {reward.status === 'sending' && (
                <Badge variant='warning' className='ml-2'>
                  {t('Unclear')}
                </Badge>
              )}
            </TableCell>
            <TableCell>
              <div className='flex justify-end gap-2'>
                {reward.status === 'sending' && (
                  <>
                    <Button
                      variant='outline'
                      size='sm'
                      disabled={settle.isPending}
                      onClick={() =>
                        settle.mutate({ id: reward.id, added: true })
                      }
                    >
                      {t('It was added')}
                    </Button>
                    <Button
                      variant='outline'
                      size='sm'
                      disabled={settle.isPending}
                      onClick={() =>
                        settle.mutate({ id: reward.id, added: false })
                      }
                    >
                      {t('It was not')}
                    </Button>
                  </>
                )}
                {reward.status === 'declined' && (
                  <Button
                    variant='ghost'
                    size='sm'
                    disabled={settle.isPending}
                    onClick={() =>
                      settle.mutate({ id: reward.id, added: false })
                    }
                  >
                    {t('Review again')}
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
