import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import '~/i18n'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiKeysDialogs } from '@/features/keys/components/api-keys-dialogs'
import {
  ApiKeysProvider,
  useApiKeys,
} from '@/features/keys/components/api-keys-provider'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { OwnGroupNotice } from '~/components/own-group-notice'

function CreateButton() {
  const { setOpen } = useApiKeys()
  return (
    <button type='button' onClick={() => setOpen('create')}>
      Create
    </button>
  )
}

async function openCreateForm(modelGroups: string[][], success = true) {
  const answers: Record<string, unknown> = {
    '/api/pricing': {
      success,
      data: modelGroups.map((enable_groups, id) => ({
        id,
        model_name: `model-${id}`,
        enable_groups,
      })),
      vendors: [],
    },
    '/api/user/self/groups': {
      success: true,
      data: {
        default: { desc: 'Standard', ratio: 1 },
        cached: { desc: 'Cheaper when cached', ratio: 0.3 },
      },
    },
    '/api/user/models': { success: true, data: [] },
    '/api/token/auto-groups': {
      success: true,
      data: { groups: [], max_count: 5 },
    },
  }
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: answers[url.split('?')[0]] ?? { success: true, data: {} },
  }))
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <ApiKeysProvider>
        <CreateButton />
        <ApiKeysDialogs
          renderGroupNotice={(group) => <OwnGroupNotice keyGroup={group} />}
        />
      </ApiKeysProvider>
    </QueryClientProvider>
  )
  await userEvent.click(screen.getByRole('button', { name: 'Create' }))
  const group = await screen.findByText('Follow user group')
  await waitFor(() =>
    expect(client.getQueryState(['pricing'])?.fetchStatus).toBe('idle')
  )
  return group
}

beforeEach(() => {
  localStorage.clear()
  useAuthStore
    .getState()
    .auth.setUser({ id: 1, username: 'ann', role: 1, group: 'default' })
})

afterEach(() => {
  useAuthStore.getState().auth.setUser(null)
})

describe('Notice under the title of the API key form', () => {
  it('shows while the key is in the empty own group and goes once another is chosen', async () => {
    const group = await openCreateForm([['cached']])
    const note = await screen.findByRole('note')
    expect(note.compareDocumentPosition(screen.getByLabelText('Name'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    )

    await userEvent.click(group)
    await userEvent.click(
      await screen.findByRole('option', { name: /Standard/ })
    )
    expect(screen.getByRole('note')).toBeInTheDocument()

    await userEvent.click(group)
    await userEvent.click(
      await screen.findByRole('option', { name: /Cheaper when cached/ })
    )
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it.each([
    ['one model is in the own group', [['cached'], ['default']], true],
    ['one model is in every group', [['cached'], ['all']], true],
    ['there are no models at all', [], true],
    ['the models could not be loaded', [['cached']], false],
  ])('stays away when %s', async (_case, modelGroups, success) => {
    await openCreateForm(modelGroups, success)

    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })
})
