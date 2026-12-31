import { api } from '@/lib/api'
import { requireServerSuccess } from '@/lib/server-error-message'

export type Redemption = {
  id: number
  user_id: number
  username: string
  /** What the administrator called the code. */
  name: string
  amount: number
  redeemed_at: number
}

export type Inviter = {
  id: number
  username: string
  active: boolean
  invited: number
  redeemed: number
  rewarded: number
  /** Redeemed by those they invited, and not decided on yet. */
  pending: Redemption[]
}

export type Reward = {
  id: number
  inviter_id: number
  username: string
  amount: number
  /** `sending` when it is not known whether the balance was added. */
  status: 'sending' | 'granted' | 'declined'
  codes: number
  redeemed: number
  created_at: string
}

export type RewardList = {
  percent: number
  inviters: Inviter[]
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
  inviter_id: number
  redemptions: number[]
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
