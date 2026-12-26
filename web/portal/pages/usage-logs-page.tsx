import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  UsageLogsProvider,
  useUsageLogsContext,
} from '@/features/usage-logs/components/usage-logs-provider'
import { UsageLogsTable } from '@/features/usage-logs/components/usage-logs-table'
import {
  isUsageLogsSectionId,
  USAGE_LOGS_DEFAULT_SECTION,
} from '@/features/usage-logs/section-registry'
import { useMediaQuery } from '@/hooks'
import { CallLogTable } from '~/pages/usage-logs/call-log-table'

const route = getRouteApi('/_authenticated/usage-logs/$section')

const SECTIONS = [
  { id: 'common', titleKey: 'Common Logs' },
  { id: 'drawing', titleKey: 'Drawing Logs' },
  { id: 'task', titleKey: 'Task Logs' },
] as const

export function UsageLogsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { section } = route.useParams()
  const category = isUsageLogsSectionId(section)
    ? section
    : USAGE_LOGS_DEFAULT_SECTION
  // Phones keep the shared cards, which are made for touch.
  const isPhone = useMediaQuery('(max-width: 640px)')
  const showCalls = category === 'common' && !isPhone

  return (
    <UsageLogsProvider>
      <SectionPageLayout fixedContent={!showCalls}>
        <SectionPageLayout.Title>{t('Usage Logs')}</SectionPageLayout.Title>
        <SectionPageLayout.Actions>
          <Tabs
            value={category}
            onValueChange={(value) =>
              void navigate({
                to: '/usage-logs/$section',
                params: { section: String(value) },
              })
            }
          >
            <TabsList>
              {SECTIONS.map((item) => (
                <TabsTrigger key={item.id} value={item.id}>
                  {t(item.titleKey)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </SectionPageLayout.Actions>
        <SectionPageLayout.Content>
          <OwnLogsOnly>
            {showCalls ? (
              <CallLogTable />
            ) : (
              <UsageLogsTable logCategory={category} />
            )}
          </OwnLogsOnly>
        </SectionPageLayout.Content>
      </SectionPageLayout>
    </UsageLogsProvider>
  )
}

// The shared provider starts administrators on everyone's logs. Hold the table
// back until the scope is switched, so the site-wide request is never sent.
export function OwnLogsOnly(props: { children: ReactNode }) {
  const { viewScope, setViewScope } = useUsageLogsContext()

  useEffect(() => {
    setViewScope('self')
  }, [setViewScope])

  return viewScope === 'self' ? props.children : null
}
