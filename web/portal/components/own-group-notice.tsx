import { Megaphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import { useAuthStore } from '@/stores/auth-store'

type OwnGroupNoticeProps = {
  /** The group chosen for the key. Empty means its owner's group. */
  keyGroup: string
}

/** Warns about a key in its owner's group while no model is in that group. */
export function OwnGroupNotice(props: OwnGroupNoticeProps) {
  const { t } = useTranslation()
  const ownGroup = useAuthStore((state) => state.auth.user?.group)
  const { models } = usePricingData()
  const isOwnGroup = !props.keyGroup || props.keyGroup === ownGroup
  const isEmpty =
    models.length > 0 &&
    !models.some((model) =>
      model.enable_groups?.some((name) => name === ownGroup || name === 'all')
    )
  if (!ownGroup || !isOwnGroup || !isEmpty) return null

  return (
    <Alert
      role='note'
      className='border-ring/35 bg-ring/10 mt-2 gap-x-3 px-3 py-2.5'
    >
      <Megaphone aria-hidden='true' className='text-ring!' />
      <AlertTitle>{t('The default group has no models')}</AlertTitle>
      <AlertDescription className='text-foreground/85'>
        {t(
          'Under "{{field}}" below, choose the group of the model you want. Otherwise this key cannot use any model.',
          { field: t('Group') }
        )}
      </AlertDescription>
    </Alert>
  )
}
