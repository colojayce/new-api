import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { buttonVariants } from '@/components/ui/button'
import { useSystemConfig } from '@/hooks/use-system-config'
import { Endpoint } from '~/components/endpoint'
import { TextLink } from '~/components/text-link'
import { useServerAddress } from '~/lib/use-server-address'

const INSTALL_COMMAND = 'curl -fsSL https://usemagpie.ai/install.sh | sh'

export function MagpieTutorial() {
  const { t } = useTranslation()
  const { systemName } = useSystemConfig()
  const origin = useServerAddress()
  // The key is left out for the person to paste in Magpie: the link stays in
  // the browser's history.
  const importLink = `https://usemagpie.ai/import#${new URLSearchParams({
    name: systemName,
    chat: `${origin}/v1`,
    anthropic: origin,
  })}`

  return (
    <div className='text-muted-foreground space-y-6 text-sm leading-relaxed'>
      <p className='max-w-3xl'>
        {t(
          'Magpie is a free, open-source app for your own computer. Import this portal once, then choose the models of DeepSeek Harness (dsh), Claude Code, Codex and other agents in one place, without editing their config files.'
        )}
      </p>
      <ol className='space-y-8'>
        <Step number={1} title={t('Install Magpie')}>
          <ul className='list-disc space-y-1 pl-5'>
            <li>
              {t(
                'macOS 12 or later: open the downloaded .dmg and drag Magpie into Applications.'
              )}
            </li>
            <li>{t('Windows: run the downloaded .exe.')}</li>
            <li>{t('Linux: run the command below in a terminal.')}</li>
          </ul>
          <OutsideLink href='https://usemagpie.ai/' variant='outline'>
            {t('Download Magpie')}
          </OutsideLink>
          <Endpoint label={t('Terminal command')} value={INSTALL_COMMAND} />
        </Step>
        <Step number={2} title={t('Import the settings into Magpie')}>
          <ol className='list-decimal space-y-1 pl-5'>
            <li>{t('Copy your API key from the keys page.')}</li>
            <li>
              {t(
                'Click Add to Magpie below. If the browser asks whether to open Magpie, allow it.'
              )}
            </li>
            <li>
              {t(
                'The name and address are already filled in. Paste your key into API key, then click Add.'
              )}
            </li>
          </ol>
          <div className='flex flex-wrap items-center gap-4'>
            <OutsideLink href={importLink}>{t('Add to Magpie')}</OutsideLink>
            <TextLink to='/keys'>{t('My keys')}</TextLink>
          </div>
          <p>
            {t(
              'If Magpie does not open, add it by hand: open Providers in Magpie, click Custom provider, fill in these two values and your key, then click Add.'
            )}
          </p>
          <div className='grid gap-3 sm:grid-cols-2'>
            <Endpoint label={t('Name')} value={systemName} />
            <Endpoint label='Base URL' value={`${origin}/v1`} />
          </div>
        </Step>
        <Step number={3} title={t('Choose a model for your agent')}>
          <p>
            {t(
              "On Magpie's Agents page, click the model next to an agent and pick one from this portal. Then start a new session in the agent; open ones keep their old model."
            )}
          </p>
        </Step>
      </ol>
    </div>
  )
}

function Step(props: { number: number; title: string; children: ReactNode }) {
  return (
    <li className='flex gap-3.5'>
      <span
        aria-hidden='true'
        className='bg-ring/15 text-ring flex size-7 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums'
      >
        {props.number}
      </span>
      <div className='min-w-0 flex-1 space-y-3'>
        <h3 className='text-foreground pt-0.5 font-semibold'>{props.title}</h3>
        {props.children}
      </div>
    </li>
  )
}

/** `LinkButton` only takes routes of the portal. */
function OutsideLink(props: {
  href: string
  variant?: 'default' | 'outline'
  children: ReactNode
}) {
  return (
    <a
      href={props.href}
      target='_blank'
      rel='noopener noreferrer'
      data-slot='button'
      className={buttonVariants({ variant: props.variant })}
    >
      {props.children}
      <ExternalLink aria-hidden='true' />
    </a>
  )
}
