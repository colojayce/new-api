import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { RichContent } from '@/components/rich-content'
import { getPrivacyPolicy, getUserAgreement } from '@/features/legal/api'
import { isHttpUrl, isLikelyHtml } from '@/lib/content-format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { PortalBrand } from '~/layout/portal-brand'
import { PortalFooter } from '~/layout/portal-footer'

const DOCUMENTS = {
  agreement: { titleKey: 'User Agreement', fetch: getUserAgreement },
  privacy: { titleKey: 'Privacy Policy', fetch: getPrivacyPolicy },
}

// The sign-in form links here when an administrator configures the documents.
// `LegalDocument` is tied to the main site's public header, which the portal
// does not have.
export function LegalPage(props: { document: keyof typeof DOCUMENTS }) {
  const { t } = useTranslation()
  const legal = DOCUMENTS[props.document]
  const query = useQuery({
    queryKey: ['portal', 'legal', props.document],
    queryFn: async () => requireServerSuccess(await legal.fetch()),
  })
  const content = query.data?.data?.trim() ?? ''

  let body = <LoadingState />
  if (query.isError) {
    body = <ErrorState onRetry={() => void query.refetch()} />
  } else if (query.isSuccess && !content) {
    body = (
      <p className='text-muted-foreground'>
        {t('This document has not been published yet.')}
      </p>
    )
  } else if (isHttpUrl(content)) {
    body = (
      <a
        href={content}
        target='_blank'
        rel='noopener noreferrer'
        className='underline underline-offset-4'
      >
        {t('View document')}
      </a>
    )
  } else if (isLikelyHtml(content)) {
    body = <RichContent mode='html' htmlVariant='isolated' content={content} />
  } else if (content) {
    body = (
      <RichContent
        mode='markdown'
        content={content}
        className='prose-invert max-w-none'
      />
    )
  }

  return (
    <div className='mx-auto flex min-h-svh w-full max-w-3xl flex-col px-4 py-8'>
      <PortalBrand className='mb-8' />
      <main className='flex-1'>
        <h1 className='mb-6 text-2xl font-semibold tracking-tight'>
          {t(legal.titleKey)}
        </h1>
        {body}
      </main>
      <PortalFooter className='pt-10' />
    </div>
  )
}
