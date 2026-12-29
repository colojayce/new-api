import { api } from '@/lib/api'

let inviteCode = ''

/** The code to sign up with. The sign-up page owns it; empty means none. */
export function setInviteCode(code: string): void {
  inviteCode = code.trim()
}

/** After the `#`, a code in a link never reaches a server log. */
export function readInviteCode(hash: string): string {
  return new URLSearchParams(hash.replace(/^#/, '')).get('invite') ?? ''
}

/**
 * Adds the code to the two requests that open an account. The shared sign-up
 * form sends them and knows nothing of invitations.
 */
export function installInviteCode(): void {
  api.interceptors.request.use((config) => {
    if (!inviteCode) return config
    if (config.url === '/api/verification') {
      config.headers.set('X-Invite-Code', inviteCode)
    } else if (config.url === '/api/user/register') {
      config.data = { ...config.data, invite_code: inviteCode }
    }
    return config
  })
}
