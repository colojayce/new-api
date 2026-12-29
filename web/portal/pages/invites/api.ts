import { api } from '@/lib/api'
import { requireServerSuccess } from '@/lib/server-error-message'

export type Invite = {
  id: number
  /** A whole address or `@example.com`; null for a code. */
  email: string | null
  /** Empty for an address, and for a code too old to be shown again. */
  code: string
  note: string
  max_uses: number | null
  uses: number
  expires_at: string | null
  expired: boolean
}

export type Invites = {
  invite_only: boolean
  email_verified: boolean
  portal_url: string
  invites: Invite[]
}

export type NewInvite = {
  email?: string
  note: string
  max_uses?: number
  days?: number
}

type Reply<T> = { success: boolean; message?: string; data?: T }

/** After the `#`, the code never reaches a server log. */
export function inviteLink(portalUrl: string, code: string): string {
  return `${portalUrl}/sign-up#invite=${code}`
}

const INVITES_PATH = '/api/portal/admin/invites'

export const INVITES_QUERY_KEY = ['portal-invites']

export async function getInvites(): Promise<Invites | undefined> {
  const { data } = await api.get<Reply<Invites>>(INVITES_PATH)
  return requireServerSuccess(data).data
}

export async function addInvite(invite: NewInvite): Promise<string> {
  const { data } = await api.post<Reply<{ code: string }>>(INVITES_PATH, invite)
  return requireServerSuccess(data).data?.code ?? ''
}

export async function removeInvite(id: number): Promise<void> {
  const { data } = await api.delete<Reply<never>>(`${INVITES_PATH}/${id}`)
  requireServerSuccess(data)
}

export async function setInviteOnly(inviteOnly: boolean): Promise<void> {
  const { data } = await api.put<Reply<never>>('/api/portal/admin/settings', {
    invite_only: inviteOnly,
  })
  requireServerSuccess(data)
}
