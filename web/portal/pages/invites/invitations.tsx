import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail, Ticket, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

import { AddDialog } from './add-dialog'
import { getInvites, INVITES_QUERY_KEY, setInviteOnly } from './api'
import { InviteTable } from './invite-table'

/** Who may open an account with a password while that takes an invitation. */
export function Invitations() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [adding, setAdding] = useState<'code' | 'email' | null>(null)
  const { data, isPending, refetch } = useQuery({
    queryKey: INVITES_QUERY_KEY,
    queryFn: getInvites,
    meta: { errorToast: false },
  })
  const change = useMutation({
    mutationFn: setInviteOnly,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: INVITES_QUERY_KEY }),
  })

  let content = (
    <ErrorState
      title={t('Invitations could not be loaded')}
      description={t('This page only works on the administration address.')}
      onRetry={() => void refetch()}
    />
  )
  if (isPending) content = <LoadingState />
  else if (data) {
    content = (
      <div className='grid min-w-0 gap-4'>
        {!data.email_verified && (
          <Alert variant='destructive'>
            <TriangleAlert aria-hidden='true' />
            <AlertDescription>
              {t(
                'Nobody can sign up with a password yet: switch on email verification under System Settings → Authentication → Basic Authentication.'
              )}
            </AlertDescription>
          </Alert>
        )}
        <Card>
          <CardContent className='flex items-center justify-between gap-6'>
            <div className='grid gap-1'>
              <Label htmlFor='invite-only'>
                {t('Signing up with a password needs an invitation')}
              </Label>
              <p
                id='invite-only-hint'
                className='text-muted-foreground text-sm'
              >
                {data.invite_only
                  ? t(
                      'Signing up with Google needs none. Existing accounts are not affected.'
                    )
                  : t('Anyone can sign up now.')}
              </p>
            </div>
            <Switch
              id='invite-only'
              aria-describedby='invite-only-hint'
              checked={data.invite_only}
              disabled={change.isPending}
              onCheckedChange={(on) => change.mutate(on)}
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            {data.invites.length > 0 ? (
              <InviteTable invites={data.invites} portalUrl={data.portal_url} />
            ) : (
              <EmptyState
                icon={Ticket}
                title={t('No invitations yet')}
                description={t(
                  'Create a code, or add the addresses that may sign up.'
                )}
              />
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <>
      {data && (
        <div className='mb-4 flex flex-wrap justify-end gap-2'>
          <Button variant='outline' onClick={() => setAdding('email')}>
            <Mail />
            {t('Add addresses')}
          </Button>
          <Button onClick={() => setAdding('code')}>
            <Ticket />
            {t('New code')}
          </Button>
        </div>
      )}
      {content}
      {adding && data && (
        <AddDialog
          kind={adding}
          portalUrl={data.portal_url}
          onClose={() => setAdding(null)}
        />
      )}
    </>
  )
}
