import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import {
  UsageLogsProvider,
  useLogsViewScope,
} from '@/features/usage-logs/components/usage-logs-provider'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'
import { OwnLogsOnly } from '~/pages/usage-logs-page'

const initialState = useAuthStore.getState()
const seenAccess: string[] = []

function AccessProbe() {
  const { viewAccess } = useLogsViewScope()
  seenAccess.push(viewAccess)
  return <p>{viewAccess}</p>
}

afterEach(() => {
  seenAccess.length = 0
  act(() => useAuthStore.setState(initialState, true))
})

describe('OwnLogsOnly', () => {
  it.each([ROLE.USER, ROLE.ADMIN, ROLE.SUPER_ADMIN])(
    'never renders logs with site-wide access for role %i',
    (role) => {
      useAuthStore.setState((state) => ({
        auth: { ...state.auth, user: { id: 1, username: 'u', role } },
      }))

      render(
        <UsageLogsProvider>
          <OwnLogsOnly>
            <AccessProbe />
          </OwnLogsOnly>
        </UsageLogsProvider>
      )

      expect(screen.getByText('self')).toBeVisible()
      expect(new Set(seenAccess)).toEqual(new Set(['self']))
    }
  )
})
