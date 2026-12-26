import type { ErrorComponentProps } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { LinkButton } from '~/components/link-button'

import { MessagePage } from './message-page'

const RELOADED_KEY = 'portal:reloaded-for'

function isMissingChunk(error: unknown): error is Error {
  return (
    error instanceof Error &&
    (error.name === 'ChunkLoadError' ||
      /^Loading (CSS )?chunk .+ failed/.test(error.message))
  )
}

/** The shared error page sends people to the upstream project's bug tracker. */
export function ErrorPage(props: ErrorComponentProps) {
  const { t } = useTranslation()

  // After an update, an open tab asks for files that no longer exist. Reload
  // once for the new ones; the marker stops a lasting failure from looping.
  useEffect(() => {
    if (!isMissingChunk(props.error)) return
    try {
      if (sessionStorage.getItem(RELOADED_KEY) === props.error.message) return
      sessionStorage.setItem(RELOADED_KEY, props.error.message)
    } catch {
      return
    }
    window.location.reload()
  }, [props.error])

  return (
    <MessagePage
      title={t('This page could not be shown')}
      description={t(
        'Reload to try again. If it keeps happening, contact your administrator.'
      )}
    >
      <Button className='h-10 px-5' onClick={() => window.location.reload()}>
        {t('Reload')}
      </Button>
      <LinkButton to='/' variant='outline' className='h-10 px-5'>
        {t('Back to Home')}
      </LinkButton>
    </MessagePage>
  )
}
