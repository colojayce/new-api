/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useQueryClient } from '@tanstack/react-query'
import { Outlet, useNavigate } from '@tanstack/react-router'
import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'

import { NavigationProgress } from '@/components/navigation-progress'
import { Toaster } from '@/components/ui/sonner'
import { ThemeCustomizationProvider } from '@/context/theme-customization-provider'
import { useSystemConfig } from '@/hooks/use-system-config'
import {
  clearAuthenticatedClientState,
  clearAuthentication,
} from '@/lib/auth-session'
import { subscribeAuthSessionEvents } from '@/lib/auth-session-sync'
import { useAuthStore } from '@/stores/auth-store'
import { trackPointerLight } from '~/motion/pointer-light'

import { PortalBackdrop } from './portal-backdrop'

export function PortalRoot() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { systemName } = useSystemConfig({ autoLoad: true })

  useEffect(() => trackPointerLight(), [])

  useEffect(() => {
    if (systemName) document.title = systemName
  }, [systemName])

  useEffect(
    () =>
      useAuthStore.subscribe((state, previousState) => {
        if (state.auth.session?.sid !== previousState.auth.session?.sid) {
          queryClient.clear()
        }
      }),
    [queryClient]
  )

  // Follow sign-in and sign-out in other tabs, as the main entry does.
  useEffect(
    () =>
      subscribeAuthSessionEvents((event) => {
        const currentSID = useAuthStore.getState().auth.session?.sid
        if (event.kind === 'authenticated') {
          if (event.sid === currentSID) return
          if (currentSID) clearAuthentication(false)
          window.location.reload()
          return
        }
        if (currentSID && event.sid === currentSID) {
          clearAuthenticatedClientState(queryClient, false)
          void navigate({ to: '/sign-in', replace: true })
        }
      }),
    [navigate, queryClient]
  )

  return (
    <MotionConfig reducedMotion='user'>
      <ThemeCustomizationProvider>
        <PortalBackdrop />
        <NavigationProgress />
        <Outlet />
        <Toaster closeButton duration={5000} position='top-center' richColors />
      </ThemeCustomizationProvider>
    </MotionConfig>
  )
}
