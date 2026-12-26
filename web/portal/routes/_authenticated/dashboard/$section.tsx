import { createFileRoute, redirect } from '@tanstack/react-router'

import { OverviewPage } from '~/pages/overview'

export const Route = createFileRoute('/_authenticated/dashboard/$section')({
  beforeLoad: ({ params }) => {
    if (params.section !== 'overview') {
      throw redirect({
        to: '/dashboard/$section',
        params: { section: 'overview' },
        replace: true,
      })
    }
  },
  component: OverviewPage,
})
