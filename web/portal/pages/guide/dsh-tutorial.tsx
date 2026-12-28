import { useTranslation } from 'react-i18next'

import { Endpoint } from '~/components/endpoint'
import { useServerAddress } from '~/lib/use-server-address'

export function DshTutorial() {
  const { t } = useTranslation()
  const origin = useServerAddress()

  return (
    <div className='text-muted-foreground space-y-4 text-sm leading-relaxed'>
      <p className='text-foreground'>
        {t('We recommend connecting it with Magpie, as described above.')}
      </p>
      <p>
        {t(
          'To connect it directly, start dsh and open Settings → Models → Add model provider → Custom model API. Enter portal as the Provider ID, fill in the API address and your key, then fetch and add the models.'
        )}
      </p>
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
        <Endpoint
          label={t('Start command (needs Node.js 24 or later)')}
          value='npx @deepseek-ai/dsh web'
        />
        <Endpoint label={t('API address (Base URL)')} value={`${origin}/v1`} />
      </div>
    </div>
  )
}
