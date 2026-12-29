import { createFileRoute } from '@tanstack/react-router'

import { resolveAuthentication } from '@/lib/auth-session'
import { OpenLayout } from '~/layout/open-layout'
import { GuidePage } from '~/pages/guide'

export const Route = createFileRoute('/guide/')({
  // Only decides the layout: the guide is open to visitors.
  beforeLoad: async () => {
    await resolveAuthentication()
  },
  component: () => (
    <OpenLayout>
      <GuidePage />
    </OpenLayout>
  ),
})
