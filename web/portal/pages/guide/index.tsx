import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ClientEndpoints } from '~/components/client-endpoints'
import { LinkButton } from '~/components/link-button'

import { MagpieTutorial } from './magpie-tutorial'
import { Troubleshooting } from './troubleshooting'

export function GuidePage() {
  const { t } = useTranslation()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>
        {t('Integration guide')}
      </SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <LinkButton to='/keys'>{t('Create a key')}</LinkButton>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className='grid w-full grid-cols-1 gap-4'>
          <Card>
            <CardHeader>
              <CardTitle>{t('Connection address')}</CardTitle>
            </CardHeader>
            <CardContent className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <ClientEndpoints />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('Connect with Magpie')}</CardTitle>
            </CardHeader>
            <CardContent>
              <MagpieTutorial />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('When a call fails')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Troubleshooting />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('Keep your key safe')}</CardTitle>
            </CardHeader>
            <CardContent className='text-muted-foreground text-sm leading-relaxed'>
              {t(
                'Anyone with the key can spend your balance. Keep it on your server, never in a web page or app that others can open. Use one key per system, so a leaked one can be turned off alone.'
              )}
            </CardContent>
          </Card>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
