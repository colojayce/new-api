import { useTranslation } from 'react-i18next'

import { OtpForm } from '@/features/auth/otp/components/otp-form'
import { AuthShell } from '~/layout/auth-shell'

export function OtpPage() {
  const { t } = useTranslation()

  return (
    <AuthShell
      title={t('Security verification')}
      description={t('Verify your identity to finish signing in.')}
    >
      <OtpForm />
    </AuthShell>
  )
}
