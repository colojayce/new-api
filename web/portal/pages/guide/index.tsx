import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LinkButton } from '~/components/link-button'

import { DshTutorial } from './dsh-tutorial'
import { MagpieTutorial } from './magpie-tutorial'
import { Troubleshooting } from './troubleshooting'
import { UrlTutorial } from './url-tutorial'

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
              <CardTitle>{t('Connect with Magpie')}</CardTitle>
            </CardHeader>
            <CardContent>
              <MagpieTutorial />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('Connect DeepSeek Harness (dsh)')}</CardTitle>
            </CardHeader>
            <CardContent>
              <DshTutorial />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('Connect with a URL')}</CardTitle>
            </CardHeader>
            <CardContent>
              <UrlTutorial />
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
