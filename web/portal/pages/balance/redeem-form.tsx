import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { getTopupInfo } from '@/features/wallet/api'
import { useRedemption } from '@/features/wallet/hooks/use-redemption'
import { requireServerSuccess } from '@/lib/server-error-message'

export function RedeemForm() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [code, setCode] = useState('')
  const { redeeming, redeemCode } = useRedemption()
  const infoQuery = useQuery({
    queryKey: ['portal', 'topup-info'],
    queryFn: async () => requireServerSuccess(await getTopupInfo()),
  })

  if (infoQuery.isPending) return <Skeleton className='h-17 w-full' />
  // On an error, still offer the form: the server decides in the end.
  if (infoQuery.data?.data?.enable_redemption === false) {
    return (
      <p className='text-muted-foreground text-sm leading-relaxed'>
        {t('Redemption is not switched on yet. Ask your administrator.')}
      </p>
    )
  }

  return (
    <form
      className='grid gap-2'
      onSubmit={async (event) => {
        event.preventDefault()
        if (!(await redeemCode(code.trim()))) return
        setCode('')
        // Balance, history and the overview all show the new amount.
        await queryClient.invalidateQueries({ queryKey: ['portal'] })
      }}
    >
      <Label htmlFor='redemption-code'>{t('Redemption Code')}</Label>
      <div className='flex gap-2.5'>
        <Input
          id='redemption-code'
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder={t('Paste the code you were given')}
          autoComplete='off'
          autoCapitalize='none'
          autoCorrect='off'
          spellCheck={false}
          disabled={redeeming}
          className='h-10 flex-1 font-mono'
        />
        <Button
          type='submit'
          disabled={redeeming || !code.trim()}
          className='h-10 px-5'
        >
          {redeeming ? t('Redeeming...') : t('Redeem code')}
        </Button>
      </div>
    </form>
  )
}
