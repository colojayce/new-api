import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Mail, Ticket, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LanguageSwitcher } from '@/components/language-switcher'
import { LoadingState } from '@/components/loading-state'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PORTAL_LANGUAGES } from '~/i18n/portal-languages'
import { PortalBrand } from '~/layout/portal-brand'

import { AddDialog } from './add-dialog'
import { getInvites, INVITES_QUERY_KEY, setInviteOnly } from './api'
import { InviteTable } from './invite-table'

/** For administrators. nginx offers it only on the administration address. */
export function InvitesPage() {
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
        <div className='my-6 flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-2xl font-semibold'>{t('Invitations')}</h1>
          {data && (
            <div className='flex flex-wrap gap-2'>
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
        </div>
        {content}
      </main>
      {adding && data && (
        <AddDialog
          kind={adding}
          portalUrl={data.portal_url}
          onClose={() => setAdding(null)}
        />
      )}
    </div>
  )
}
