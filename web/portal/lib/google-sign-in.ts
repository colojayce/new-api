import { api } from '@/lib/api'

/** The one outside provider the portal's nginx forwards, by its slug. */
export const GOOGLE_PROVIDER = 'google'

const STARTED_LOGIN_KEY = 'portal_oauth_login'

/**
 * Remembers in this tab that it asked to sign in. The server accepts a
 * callback from any browser, so without this a link could sign someone in to
 * another person's account.
 */
export function installOAuthStartMemory(): void {
  api.interceptors.response.use((response) => {
    const state = response.data?.data?.flow_token
    if (response.config.url === '/api/oauth/state' && state) {
      rememberOAuthStart(state)
    }
    return response
  })
}

export function rememberOAuthStart(state: string): void {
  try {
    window.sessionStorage.setItem(STARTED_LOGIN_KEY, state)
  } catch {
    // Without storage the callback is refused, which is the safe outcome.
  }
}

/**
 * Whether this tab, or the page that opened it to link an account, started the
 * flow a callback belongs to.
 */
export function wasOAuthStartedHere(provider: string, state: unknown): boolean {
  if (typeof state !== 'string' || !state) return false
  try {
    if (window.sessionStorage.getItem(STARTED_LOGIN_KEY) === state) return true
    const popup = window.sessionStorage.getItem(`oauth_popup_flow:${provider}`)
    return popup !== null && JSON.parse(popup)?.state === state
  } catch {
    return false
  }
}
