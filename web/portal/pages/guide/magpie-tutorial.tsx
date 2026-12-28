import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { buttonVariants } from '@/components/ui/button'
import { useSystemConfig } from '@/hooks/use-system-config'
import { useServerAddress } from '~/lib/use-server-address'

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
    <div className='text-muted-foreground space-y-5 text-sm leading-relaxed'>
      <p>
        {t(
          'A free app that sets the model of dsh, Claude Code, Codex and other agents for you.'
        )}
      </p>
      <ol className='grid gap-6 md:grid-cols-3'>
        <Step number={1} title={t('Install')}>
          <p>{t('For macOS, Windows and Linux.')}</p>
          <OutsideLink href='https://usemagpie.ai/' variant='outline'>
            {t('Download Magpie')}
          </OutsideLink>
        </Step>
        <Step number={2} title={t('Import')}>
          <p>
            {t('Paste your API key in the window that opens, then add it.')}
          </p>
          <OutsideLink href={importLink}>{t('Add to Magpie')}</OutsideLink>
        </Step>
        <Step number={3} title={t('Choose a model')}>
          <p>
            {t(
              "Pick a model for your agent on Magpie's Agents page, then start a new session in the agent."
            )}
          </p>
        </Step>
      </ol>
    </div>
  )
}

function Step(props: { number: number; title: string; children: ReactNode }) {
  return (
    <li className='flex gap-3'>
      <span
        aria-hidden='true'
        className='bg-ring/15 text-ring flex size-7 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums'
      >
        {props.number}
      </span>
      <div className='min-w-0 flex-1 space-y-2.5'>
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
