import type { ReactNode } from 'react'

import { useAuthStore } from '@/stores/auth-store'

import { PortalLayout } from './portal-layout'
import { VisitorLayout } from './visitor-layout'

/** For pages open to all: inside the console for those signed in to it. */
export function OpenLayout(props: { children: ReactNode }) {
  const signedIn = useAuthStore((state) => Boolean(state.auth.user))
  const Layout = signedIn ? PortalLayout : VisitorLayout
  return <Layout>{props.children}</Layout>
}
