import { createFileRoute, redirect } from '@tanstack/react-router'

import { resolveAuthentication } from '@/lib/auth-session'
import { useAuthStore } from '@/stores/auth-store'
import { SignUpPage } from '~/pages/sign-up-page'

export const Route = createFileRoute('/(auth)/sign-up')({
  component: SignUpPage,
  beforeLoad: async () => {
    await resolveAuthentication()
    if (useAuthStore.getState().auth.user) {
      throw redirect({ href: '/dashboard/overview', replace: true })
    }
  },
})
