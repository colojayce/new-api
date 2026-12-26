import { useTranslation } from 'react-i18next'

import { useServerAddress } from '~/lib/use-server-address'

import { Endpoint } from './endpoint'

/** Claude clients append `/v1` themselves; OpenAI-style ones expect it. */
export function ClientEndpoints() {
  const { t } = useTranslation()
  const address = useServerAddress()

  return (
    <>
      <Endpoint
        label={t('OpenAI-compatible clients')}
        value={`${address}/v1`}
      />
      <Endpoint label={t('Claude clients')} value={address} />
    </>
  )
}
