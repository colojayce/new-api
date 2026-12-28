import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { Endpoint } from '~/components/endpoint'
import { TextLink } from '~/components/text-link'
import { useServerAddress } from '~/lib/use-server-address'

/** Anthropic clients add `/v1` to the base URL themselves; OpenAI ones do not. */
const TOOLS = [
  {
    nameKey: 'Codex',
    protocol: 'OpenAI Responses',
    basePath: '/v1',
    requestPath: '/v1/responses',
  },
  {
    nameKey: 'Claude Code',
    protocol: 'Anthropic Messages',
    basePath: '',
    requestPath: '/v1/messages',
  },
  {
    nameKey: 'Other tools',
    protocol: 'OpenAI Chat',
    basePath: '/v1',
    requestPath: '/v1/chat/completions',
  },
]

const ROW =
  'grid grid-cols-1 gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] xl:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1.55fr)]'

export function UrlTutorial() {
  const { t } = useTranslation()
  const origin = useServerAddress()

  const fullAddressLabel = t('Full address, if your tool asks for it')

  return (
    <div className='text-muted-foreground space-y-3 text-sm leading-relaxed'>
      <div className='flex flex-wrap items-center justify-between gap-x-5 gap-y-2'>
        <p className='text-foreground'>
          {t(
            'We recommend managing your tools with Magpie, as described above.'
          )}
        </p>
        <div className='flex gap-x-5'>
          <TextLink to='/keys'>{t('My keys')}</TextLink>
          <TextLink to='/pricing'>{t('All models')}</TextLink>
        </div>
      </div>
      <p>
        {t(
          'To connect a tool directly, use the Responses protocol for Codex, the Anthropic protocol for Claude Code, and the widely supported OpenAI Chat protocol for everything else. Fill in the Base URL, your API key and a model name.'
        )}
      </p>
      <div>
        {/* From this width on, one row of labels serves every tool. */}
        <div
          aria-hidden='true'
          className={cn(ROW, 'hidden pb-1.5 text-xs xl:grid')}
        >
          <span className='col-start-2'>Base URL</span>
          <span>{fullAddressLabel}</span>
        </div>
        <ul className='max-xl:divide-y xl:space-y-3'>
          {TOOLS.map((tool) => (
            <li
              key={tool.nameKey}
              className={cn(ROW, 'items-center max-xl:py-3 max-xl:last:pb-0')}
            >
              <div className='flex items-center gap-2 max-md:justify-between md:max-xl:col-span-2 xl:flex-col xl:items-start xl:gap-0.5'>
                <h3 className='text-foreground font-semibold'>
                  {t(tool.nameKey)}
                </h3>
                <Badge className='bg-ring/15 text-ring'>{tool.protocol}</Badge>
              </div>
              <Endpoint
                label='Base URL'
                labelClassName='xl:sr-only'
                value={origin + tool.basePath}
              />
              <Endpoint
                label={fullAddressLabel}
                labelClassName='xl:sr-only'
                value={origin + tool.requestPath}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
