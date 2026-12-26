import { useTranslation } from 'react-i18next'

import { LinkButton } from '~/components/link-button'
import { AuthShell } from '~/layout/auth-shell'

export function ForgotPasswordPage() {
  const { t } = useTranslation()

  return (
    <AuthShell
      title={t('Forgot your password?')}
      description={t(
        'Contact your administrator to reset it. You can change it yourself after signing in.'
      )}
    >
      <LinkButton to='/sign-in' variant='outline' className='h-10 w-full'>
        {t('Back to sign in')}
      </LinkButton>
    </AuthShell>
  )
}
