import { useStatus } from '@/hooks/use-status'

import { resolveServerAddress } from './server-address'

export function useServerAddress(): string {
  const { status } = useStatus()
  return resolveServerAddress(status?.server_address, window.location.origin)
}
