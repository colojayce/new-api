import { useTranslation } from 'react-i18next'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Endpoint } from '~/components/endpoint'
import { TextLink } from '~/components/text-link'
import { useServerAddress } from '~/lib/use-server-address'

/** Anthropic clients add `/v1` to the base URL themselves; OpenAI ones do not. */
const PROTOCOLS = [
  {
    id: 'chat',
    name: 'OpenAI Chat',
    hintKey: 'Most tools support it. Choose this one if you are not sure.',
    basePath: '/v1',
    requestPath: '/v1/chat/completions',
    keyHeader: 'Authorization: Bearer YOUR_API_KEY',
  },
  {
    id: 'responses',
    name: 'OpenAI Responses',
    hintKey: 'Codex uses this one.',
    basePath: '/v1',
    requestPath: '/v1/responses',
    keyHeader: 'Authorization: Bearer YOUR_API_KEY',
  },
  {
    id: 'messages',
    name: 'Anthropic',
    hintKey: 'Claude Code uses this one. The Base URL has no /v1 at the end.',
    basePath: '',
    requestPath: '/v1/messages',
    keyHeader: 'x-api-key: YOUR_API_KEY',
  },
]

export function UrlTutorial() {
  const { t } = useTranslation()
  const origin = useServerAddress()

  return (
    <div className='text-muted-foreground space-y-4 text-sm leading-relaxed'>
      <p>
        {t(
          'Add a custom provider in your tool, choose a protocol, then fill in the Base URL, your API key and a model name.'
        )}
      </p>
      <div className='flex flex-wrap gap-x-5 gap-y-2'>
        <TextLink to='/keys'>{t('My keys')}</TextLink>
        <TextLink to='/pricing'>{t('All models')}</TextLink>
      </div>
      <Tabs defaultValue={PROTOCOLS[0].id} className='min-w-0'>
        <TabsList className='no-scrollbar max-w-full justify-start overflow-x-auto overflow-y-hidden'>
          {PROTOCOLS.map((protocol) => (
            <TabsTrigger key={protocol.id} value={protocol.id}>
              {protocol.name}
            </TabsTrigger>
          ))}
        </TabsList>
        {PROTOCOLS.map((protocol) => (
          <TabsContent
            key={protocol.id}
            value={protocol.id}
            className='min-w-0 space-y-4 pt-2'
          >
            <p>{t(protocol.hintKey)}</p>
            <Endpoint label='Base URL' value={origin + protocol.basePath} />
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <Endpoint
                label={t('Full address, if your tool asks for it')}
                value={origin + protocol.requestPath}
              />
              <Endpoint
                label={t('Key header, for your own programs')}
                value={protocol.keyHeader}
              />
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
