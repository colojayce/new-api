import { createFileRoute } from '@tanstack/react-router'

import { ReferralPage } from '~/pages/referral-page'

export const Route = createFileRoute('/_authenticated/referral/')({
  component: ReferralPage,
})
