import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  CodeBlock,
  CodeBlockCopyButton,
} from '@/components/ai-elements/code-block'
import { SectionPageLayout } from '@/components/layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getUserModels } from '@/features/playground/api'
import { ClientEndpoints } from '~/components/client-endpoints'
import { LinkButton } from '~/components/link-button'
import { useServerAddress } from '~/lib/use-server-address'

import { buildIntegrationExamples } from './integration-examples'
import { Troubleshooting } from './troubleshooting'

const FALLBACK_MODEL = 'MODEL_NAME'

export function GuidePage() {
  const { t } = useTranslation()
  const [modelInput, setModelInput] = useState('')
  const modelsQuery = useQuery({
    queryKey: ['portal', 'user-models'],
    queryFn: () => getUserModels(''),
  })
  const models = modelsQuery.data ?? []
  const origin = useServerAddress()
  const model = modelInput.trim() || models[0]?.value || FALLBACK_MODEL
  const examples = buildIntegrationExamples(origin, model)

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
              <CardTitle>{t('Examples')}</CardTitle>
            </CardHeader>
            <CardContent className='grid grid-cols-1 gap-4'>
              <div className='grid max-w-md gap-2'>
                <Label htmlFor='guide-model'>{t('Model')}</Label>
                <Input
                  id='guide-model'
                  list='guide-models'
                  value={modelInput}
                  placeholder={model}
                  onChange={(event) => setModelInput(event.target.value)}
                />
                <datalist id='guide-models'>
                  {models.map((item) => (
                    <option key={item.value} value={item.value} />
                  ))}
                </datalist>
              </div>
              <Tabs defaultValue={examples[0].id}>
                <TabsList className='max-w-full overflow-x-auto'>
                  {examples.map((example) => (
                    <TabsTrigger key={example.id} value={example.id}>
                      {example.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {examples.map((example) => (
                  <TabsContent key={example.id} value={example.id}>
                    <CodeBlock
                      code={example.code}
                      language={example.language}
                      enableCollapse={false}
                      showLineNumbers
                      showToolbar
                      title={example.label}
                    >
                      <CodeBlockCopyButton />
                    </CodeBlock>
                  </TabsContent>
                ))}
              </Tabs>
              <p className='text-muted-foreground text-sm'>
                {t(
                  'Keep streaming on for long answers. A request that stays silent for about two minutes can be cut off on the way.'
                )}
              </p>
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
