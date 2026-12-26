import { api } from '@/lib/api'

import { GOOGLE_PROVIDER } from './google-sign-in'
import { resolveServerAddress } from './server-address'

type ChatPreset = Record<string, string>

/**
 * new-api ships chat presets that open third-party websites with the API key in
 * the address. Keep only the ones that hand it to an app on this computer.
 */
export function keepLocalChatApps(chats: unknown): ChatPreset[] {
  let presets = chats
  if (typeof chats === 'string') {
    try {
      presets = JSON.parse(chats)
    } catch {
      return []
    }
  }
  if (!Array.isArray(presets)) return []
  return presets.filter((preset: ChatPreset) =>
    Object.values(preset ?? {}).every(
      (target) => typeof target === 'string' && !/^\s*https?:/i.test(target)
    )
  )
}

/**
 * Reused pages read the status response from a cache and from storage. Adjust
 * it once, as it arrives, so every page follows the portal's rules.
 */
export function installStatusPolicy(): void {
  api.interceptors.response.use((response) => {
    const status = response.data?.data
    if (response.config.url === '/api/status' && status) {
      status.server_address = resolveServerAddress(
        status.server_address,
        window.location.origin
      )
      status.chats = keepLocalChatApps(status.chats)
      // nginx forwards only this one; a button for another would not work.
      status.custom_oauth_providers = status.custom_oauth_providers?.filter(
        (provider: { slug: string }) => provider.slug === GOOGLE_PROVIDER
      )
    }
    return response
  })
}
