import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { SignUpForm } from '@/features/auth/sign-up/components/sign-up-form'
import { useStatus } from '@/hooks/use-status'
import { AuthShell } from '~/layout/auth-shell'

export function SignUpPage() {
  const { t } = useTranslation()
  const { status } = useStatus()

  return (
    <AuthShell
      title={t('Create an account')}
      description={
        status?.email_verification
          ? t('We will email you a code to confirm the address is yours.')
          : t('Choose a username and a password.')
      }
    >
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
