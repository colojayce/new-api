import { useStatus } from '@/hooks/use-status'

/** Whether visitors can create an account with an email and a password. */
export function useSignUpOpen(): boolean {
  const { status } = useStatus()
  return Boolean(status?.register_enabled && status.password_register_enabled)
}
