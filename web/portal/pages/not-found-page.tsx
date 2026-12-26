import { useTranslation } from 'react-i18next'

import { LinkButton } from '~/components/link-button'

import { MessagePage } from './message-page'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <MessagePage
      title={t('Page not found')}
      description={t('The address may be wrong, or the page has moved.')}
    >
      <LinkButton to='/' className='h-10 px-5'>
        {t('Back to Home')}
      </LinkButton>
    </MessagePage>
  )
}
