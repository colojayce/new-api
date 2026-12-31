import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SignUpForm } from '@/features/auth/sign-up/components/sign-up-form'
import { useStatus } from '@/hooks/use-status'
import { AuthShell } from '~/layout/auth-shell'
import { readInviteCode, setInviteCode } from '~/lib/invite-code'
import { useInviteOnly } from '~/lib/use-invite-only'
import { useSignUpOpen } from '~/lib/use-sign-up-open'

export function SignUpPage() {
  const { t } = useTranslation()
  const { status } = useStatus()
  const signUpOpen = useSignUpOpen()
  const inviteOnly = useInviteOnly()
  const provider = status?.custom_oauth_providers?.[0]
  const [code, setCode] = useState(() => readInviteCode(window.location.hash))

  useEffect(() => {
    setInviteCode(code)
    return () => setInviteCode('')
  }, [code])

  let description = t('Choose a username and a password.')
  if (inviteOnly && provider) {
    description = t(
      'Signing up with a password needs an invitation. Continuing with {{name}} does not.',
      { name: provider.name }
    )
  } else if (inviteOnly) {
    description = t(
      'You need an invitation to sign up. We will email a code to confirm the address is yours.'
    )
  } else if (status?.email_verification) {
    description = t('We will email you a code to confirm the address is yours.')
  }

  return (
    <AuthShell title={t('Create an account')} description={description}>
      {signUpOpen && (
        <div className='mb-4 grid gap-2'>
          <Label htmlFor='invite-code'>
            {inviteOnly
              ? t('Invitation code')
              : t('Invitation code (optional)')}
          </Label>
          <Input
            id='invite-code'
            value={code}
            onChange={(event) => setCode(event.target.value)}
            aria-describedby='invite-code-hint'
            autoComplete='off'
            autoCapitalize='none'
            autoCorrect='off'
            spellCheck={false}
            className='font-mono'
          />
          <p id='invite-code-hint' className='text-muted-foreground text-xs'>
            {inviteOnly
              ? t(
                  'From us or from a friend with an account. Leave this empty if your email address has been invited.'
                )
              : t('From the friend who invited you.')}
          </p>
        </div>
      )}
      {/* As on the sign-in page: names and codes stay as typed. */}
      <SignUpForm autoCapitalize='none' autoCorrect='off' spellCheck={false} />
      <p className='text-muted-foreground mt-6 text-center text-sm'>
        {t('Already have an account?')}{' '}
        <Link
          to='/sign-in'
          className='text-foreground font-medium underline underline-offset-4'
        >
          {t('Sign in')}
        </Link>
      </p>
    </AuthShell>
  )
}
