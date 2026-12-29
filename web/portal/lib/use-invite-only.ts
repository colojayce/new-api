import { useQuery } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { requireServerSuccess } from '@/lib/server-error-message'

type SignUpRules = { success: boolean; data?: { invite_only: boolean } }

/** Whether signing up takes an invitation. The server decides in the end. */
export function useInviteOnly(): boolean {
  const { data } = useQuery({
    queryKey: ['portal-sign-up-rules'],
    queryFn: async () =>
      requireServerSuccess(
        (await api.get<SignUpRules>('/api/portal/sign-up')).data
      ),
    meta: { errorToast: false },
  })
  return data?.data?.invite_only ?? false
}
