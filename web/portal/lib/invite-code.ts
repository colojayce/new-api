import { api } from '@/lib/api'

// new-api refuses to start signing in with a longer one.
const LONGEST_PERSONAL_CODE = 32

let inviteCode = ''

/** The code to sign up with. The sign-up page owns it; empty means none. */
export function setInviteCode(code: string): void {
  inviteCode = code.trim()
}

/** After the `#`, a code in a link never reaches a server log. */
export function inviteLink(portalUrl: string, code: string): string {
  return `${portalUrl}/sign-up#invite=${code}`
}

export function readInviteCode(hash: string): string {
  return new URLSearchParams(hash.replace(/^#/, '')).get('invite') ?? ''
}

/**
 * Adds the code to the requests that open an account. The shared sign-up form
 * sends them and knows nothing of invitations. Signing up with Google needs no
 * invitation, but new-api then learns who invited the person.
 */
export function installInviteCode(): void {
  api.interceptors.request.use((config) => {
    if (!inviteCode) return config
    if (config.url === '/api/verification') {
      config.headers.set('X-Invite-Code', inviteCode)
    } else if (config.url === '/api/user/register') {
      config.data = { ...config.data, invite_code: inviteCode }
    } else if (
      config.url === '/api/oauth/state' &&
      config.data?.intent === 'login' &&
      inviteCode.length <= LONGEST_PERSONAL_CODE
    ) {
      config.data = { ...config.data, aff: inviteCode }
    }
    return config
  })
}
