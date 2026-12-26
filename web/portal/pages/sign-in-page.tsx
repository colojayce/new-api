import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { UserAuthForm } from '@/features/auth/sign-in/components/user-auth-form'
import { AuthShell } from '~/layout/auth-shell'

export function SignInPage() {
  const { t } = useTranslation()
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })

  return (
    <AuthShell
      title={t('One key for every model')}
      description={t('Accounts are created by your administrator.')}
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
