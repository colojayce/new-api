import { createFileRoute, notFound, redirect } from '@tanstack/react-router'

import { resolveAuthentication } from '@/lib/auth-session'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'
import { InvitesPage } from '~/pages/invites'

export const Route = createFileRoute('/invites/')({
  beforeLoad: async ({ location }) => {
    await resolveAuthentication()
    const { user } = useAuthStore.getState().auth
    if (!user) {
      throw redirect({ to: '/sign-in', search: { redirect: location.href } })
    }
    if ((user.role ?? 0) < ROLE.ADMIN) throw notFound()
  },
  component: InvitesPage,
})
