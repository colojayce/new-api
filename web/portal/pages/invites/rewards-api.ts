import { api } from '@/lib/api'
import { requireServerSuccess } from '@/lib/server-error-message'

/** Redeemed by someone who was invited, and not decided on yet. */
export type Redemption = {
  id: number
  /** What the administrator called the code. */
  name: string
  amount: number
  redeemed_at: number
  user_id: number
  username: string
  inviter_id: number
  inviter_username: string
  inviter_active: boolean
}

export type Reward = {
  id: number
  amount: number
  /** `sending` when it is not known whether the balance was added. */
  status: 'sending' | 'granted' | 'declined'
  created_at: string
  inviter_id: number
  inviter_username: string
  /** 0 once the account has been erased. */
  user_id: number
  username: string
  redeemed: number
}

export type RewardList = {
  percent: number
  pending: Redemption[]
  rewards: Reward[]
}

type Reply<T> = { success: boolean; message?: string; data?: T }

const REWARDS_PATH = '/api/portal/admin/rewards'

export const REWARDS_QUERY_KEY = ['portal-rewards']

export async function getRewards(): Promise<RewardList | undefined> {
  const { data } = await api.get<Reply<RewardList>>(REWARDS_PATH)
  return requireServerSuccess(data).data
}

/** Adds the amount to the inviter's balance. An amount of 0 declines. */
export async function addReward(reward: {
  redemption_id: number
  amount: number
}): Promise<void> {
  const { data } = await api.post<Reply<never>>(REWARDS_PATH, reward)
  requireServerSuccess(data)
}

export async function settleReward(settled: {
  id: number
  added: boolean
}): Promise<void> {
  const { data } = await api.put<Reply<never>>(
    `${REWARDS_PATH}/${settled.id}`,
    { added: settled.added }
  )
  requireServerSuccess(data)
}

export async function setRewardPercent(percent: number): Promise<void> {
  const { data } = await api.put<Reply<never>>('/api/portal/admin/settings', {
    reward_percent: percent,
  })
  requireServerSuccess(data)
}
