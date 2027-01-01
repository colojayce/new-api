import { ChevronDown, Globe, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ApiKeysDialogs } from '@/features/keys/components/api-keys-dialogs'
import {
  ApiKeysProvider,
  useApiKeys,
} from '@/features/keys/components/api-keys-provider'
import { ApiKeysTable } from '@/features/keys/components/api-keys-table'
import { ClientEndpoints } from '~/components/client-endpoints'
import { OwnGroupNotice } from '~/components/own-group-notice'

export function KeysPage() {
  const { t } = useTranslation()

  return (
    <ApiKeysProvider>
      <SectionPageLayout fixedContent>
        <SectionPageLayout.Title>{t('API Keys')}</SectionPageLayout.Title>
        <SectionPageLayout.Actions>
          <KeysActions />
        </SectionPageLayout.Actions>
        <SectionPageLayout.Content>
          <ApiKeysTable compact />
        </SectionPageLayout.Content>
      </SectionPageLayout>
      <ApiKeysDialogs
        renderGroupNotice={(group) => <OwnGroupNotice keyGroup={group} />}
      />
    </ApiKeysProvider>
  )
}

// The shared buttons list the bare server address, which OpenAI-style clients
// reject without `/v1`.
function KeysActions() {
  const { t } = useTranslation()
  const { setOpen } = useApiKeys()

  return (
    <>
      <Popover>
        <PopoverTrigger render={<Button variant='outline' />}>
          <Globe aria-hidden='true' />
          {t('API Addresses')}
          <ChevronDown aria-hidden='true' />
        </PopoverTrigger>
        <PopoverContent
          align='end'
          className='w-96 max-w-[calc(100vw-2rem)] gap-4 p-4'
        >
          <PopoverTitle>{t('API Addresses')}</PopoverTitle>
          <ClientEndpoints />
        </PopoverContent>
      </Popover>
      <Button onClick={() => setOpen('create')}>
        <Plus aria-hidden='true' />
        {t('Create API Key')}
      </Button>
    </>
  )
}
