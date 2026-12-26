import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { UserAuthForm } from '@/features/auth/sign-in/components/user-auth-form'
import { useStatus } from '@/hooks/use-status'
import { AuthShell } from '~/layout/auth-shell'

export function SignInPage() {
  const { t } = useTranslation()
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })
  const { status } = useStatus()
  const provider = status?.custom_oauth_providers?.[0]

  return (
    <AuthShell
      title={t('One key for every model')}
      description={
        provider && status?.register_enabled
          ? t(
              'New here? Continue with {{name}} and your account is created for you.',
              { name: provider.name }
            )
          : t('Accounts are created by your administrator.')
      }
    >
      {/* The fields inherit these. Without them phones and some desktop apps
          capitalize the first letter of a username. */}
      <UserAuthForm
        redirectTo={redirect}
        autoCapitalize='none'
        autoCorrect='off'
        spellCheck={false}
      />
    </AuthShell>
  )
}
