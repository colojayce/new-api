import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyButton } from '@/components/copy-button'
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
import { formatTimestampToDate } from '@/lib/format'
import { inviteLink } from '~/lib/invite-code'

import { INVITES_QUERY_KEY, removeInvite, type Invite } from './api'

type InviteTableProps = {
  invites: Invite[]
  portalUrl: string
}

export function InviteTable(props: InviteTableProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [removing, setRemoving] = useState<Invite | null>(null)
  const remove = useMutation({
    mutationFn: removeInvite,
    onSuccess: () => setRemoving(null),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: INVITES_QUERY_KEY }),
  })

  const nameOf = (invite: Invite) => {
    if (!invite.email) return t('Invitation code')
    return invite.email.startsWith('@')
      ? t('Everyone at {{domain}}', { domain: invite.email })
      : invite.email
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('Invitation')}</TableHead>
            <TableHead>{t('Note')}</TableHead>
            <TableHead>{t('Used')}</TableHead>
            <TableHead>{t('Expires')}</TableHead>
            <TableHead className='w-0' />
          </TableRow>
        </TableHeader>
        <TableBody>
          {props.invites.map((invite) => {
            const expiry = invite.expires_at && Date.parse(invite.expires_at)
            return (
              <TableRow key={invite.id}>
                <TableCell className='font-medium'>
                  {invite.code ? (
                    <span className='flex items-center gap-1'>
                      <code className='font-mono whitespace-nowrap'>
                        {invite.code}
                      </code>
                      <CopyButton
                        value={invite.code}
                        aria-label={t('Copy {{name}}', {
                          name: t('Invitation code'),
                        })}
                      />
                    </span>
                  ) : (
                    nameOf(invite)
                  )}
                </TableCell>
                <TableCell className='text-muted-foreground max-w-60 truncate'>
                  {invite.note || '—'}
                </TableCell>
                <TableCell className='tabular-nums'>
                  {invite.max_uses
                    ? t('Used {{used}} of {{total}}', {
                        used: invite.uses,
                        total: invite.max_uses,
                      })
                    : t('Used {{used}} times', { used: invite.uses })}
                </TableCell>
                <TableCell>
                  {invite.expired && (
                    <Badge variant='secondary'>{t('Expired')}</Badge>
                  )}
                  {!invite.expired &&
                    (expiry
                      ? formatTimestampToDate(expiry, 'milliseconds')
                      : t('No expiry'))}
                </TableCell>
                <TableCell>
                  <div className='flex items-center justify-end gap-1'>
                    {invite.code && props.portalUrl.startsWith('http') && (
                      <CopyButton
                        value={inviteLink(props.portalUrl, invite.code)}
                        aria-label={t('Copy link')}
                        variant='outline'
                        size='sm'
                      >
                        {t('Copy link')}
                      </CopyButton>
                    )}
                    <Button
                      variant='ghost'
                      size='icon'
                      aria-label={`${t('Remove invitation')}: ${invite.note || nameOf(invite)}`}
                      onClick={() => setRemoving(invite)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={t('Remove this invitation?')}
        desc={t(
          'It can no longer be used to sign up. Accounts already created stay.'
        )}
        confirmText={t('Remove invitation')}
        destructive
        isLoading={remove.isPending}
        handleConfirm={() => removing && remove.mutate(removing.id)}
      />
    </>
  )
}
