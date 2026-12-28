import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useSystemConfigStore } from '@/stores/system-config-store'

const SCRIPT = '../../public/static/title-1.js'

beforeEach(() => {
  vi.resetModules()
  localStorage.clear()
  document.title = 'New API'
})

describe('title while the portal loads', () => {
  it('is the system name remembered from the last visit', async () => {
    useSystemConfigStore.getState().setConfig({ systemName: '公司 AI' })

    await import(/* @vite-ignore */ SCRIPT)

    expect(document.title).toBe('公司 AI')
  })

  it.each([null, 'not json', '{}'])(
    'stays as the page has it when storage holds %j',
    async (stored) => {
      if (stored !== null) localStorage.setItem('system-config-storage', stored)

      await import(/* @vite-ignore */ SCRIPT)

      expect(document.title).toBe('New API')
    }
  )
})
