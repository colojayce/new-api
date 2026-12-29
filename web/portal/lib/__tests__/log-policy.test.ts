import { describe, expect, it } from 'vitest'

import { api } from '@/lib/api'
import { installLogPolicy } from '~/lib/log-policy'

installLogPolicy()

/** Sends the request through the real client, answered by this item. */
async function receive(url: string, item: Record<string, unknown>) {
  const response = await api.get(url, {
    adapter: async (config) => ({
      data: { success: true, data: { items: [item], total: 1 } },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }),
  })
  return response.data.data.items[0]
}

describe('log policy', () => {
  it('drops upstream model names from call logs and keeps the rest', async () => {
    const log = await receive('/api/log/self?p=1', {
      model_name: 'chat',
      other: JSON.stringify({
        cache_tokens: 900,
        is_model_mapped: true,
        upstream_model_name: 'group/chat',
        response_model: { upstream_model: 'group/chat' },
      }),
    })

    expect(log.model_name).toBe('chat')
    expect(JSON.parse(log.other)).toEqual({ cache_tokens: 900 })
  })

  it('drops them from task logs too', async () => {
    const task = await receive('/api/task/self?p=2', {
      properties: { input: 'a cat', upstream_model_name: 'group/video' },
    })

    expect(task.properties).toEqual({ input: 'a cat' })
  })

  it.each(['', '{"cache_tokens":900}'])(
    'leaves details without them as they are: %j',
    async (other) => {
      expect((await receive('/api/log/self?p=3', { other })).other).toBe(other)
    }
  )

  it('shows nothing of details it cannot read', async () => {
    const log = await receive('/api/log/self?p=4', {
      other: '{"upstream_model_name":"group/chat"',
    })

    expect(log.other).toBe('')
  })
})
