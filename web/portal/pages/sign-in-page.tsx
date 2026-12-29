import { Link, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { UserAuthForm } from '@/features/auth/sign-in/components/user-auth-form'
import { useStatus } from '@/hooks/use-status'
import { AuthShell } from '~/layout/auth-shell'
import { useInviteOnly } from '~/lib/use-invite-only'
import { useSignUpOpen } from '~/lib/use-sign-up-open'

export function SignInPage() {
  const { t } = useTranslation()
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })
  const { status } = useStatus()
  const signUpOpen = useSignUpOpen()
  const provider = status?.custom_oauth_providers?.[0]
  const inviteOnly = useInviteOnly()
  let description = t('Accounts are created by your administrator.')
  if (signUpOpen) {
    description = t('Sign in to manage your keys and see your usage.')
  } else if (inviteOnly && status?.register_enabled) {
    description = t(
      'New here? You need an invitation. Your email address may already have one.'
    )
  } else if (provider && status?.register_enabled) {
    description = t(
      'New here? Continue with {{name}} and your account is created for you.',
      { name: provider.name }
    )
  }

  return (
    <AuthShell title={t('One key for every model')} description={description}>
      {/* The fields inherit these. Without them phones and some desktop apps
          capitalize the first letter of a username. */}
      <UserAuthForm
        redirectTo={redirect}
        autoCapitalize='none'
        autoCorrect='off'
        spellCheck={false}
      />
      {signUpOpen && (
        <p className='text-muted-foreground mt-6 text-center text-sm'>
          {t("Don't have an account?")}{' '}
          <Link
            to='/sign-up'
            className='text-foreground font-medium underline underline-offset-4'
          >
            {t('Create account')}
          </Link>
        </p>
      )}
    </AuthShell>
  )
}
