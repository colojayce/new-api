import { useTranslation } from 'react-i18next'

import { Endpoint } from '~/components/endpoint'
import { useServerAddress } from '~/lib/use-server-address'

import { Step } from './step'

export function DshTutorial() {
  const { t } = useTranslation()
  const origin = useServerAddress()

  return (
    <div className='text-muted-foreground space-y-5 text-sm leading-relaxed'>
      <p>
        {t(
          "DeepSeek's open-source agent. This connects it directly, without Magpie."
        )}
      </p>
      <ol className='grid grid-cols-1 gap-6 md:grid-cols-3'>
        <Step number={1} title={t('Start dsh')}>
          <p>
            {t(
              'Install Node.js 24 or later, then run this in a terminal. dsh opens in your browser.'
            )}
          </p>
          <Endpoint
            label={t('Terminal command')}
            value='npx @deepseek-ai/dsh web'
          />
        </Step>
        <Step number={2} title={t('Add this portal')}>
          <p>
            {t(
              'Open Settings → Models → Add model provider → Custom model API. Fill in these two values and your API key, and keep the protocol on OpenAI Chat Completions.'
            )}
          </p>
          <Endpoint label='Provider ID' value='portal' />
          <Endpoint
            label={t('API address (Base URL)')}
            value={`${origin}/v1`}
          />
        </Step>
        <Step number={3} title={t('Choose a model')}>
          <p>
            {t(
              'Click Fetch available models, tick the ones you want, then click Create provider. Pick a model next to the message box to start.'
            )}
          </p>
        </Step>
      </ol>
    </div>
  )
}
