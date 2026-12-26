import { createFileRoute } from '@tanstack/react-router'

import { BalancePage } from '~/pages/balance'

export const Route = createFileRoute('/_authenticated/wallet/')({
  component: BalancePage,
})
