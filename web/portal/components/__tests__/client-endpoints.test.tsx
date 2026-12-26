import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import '~/i18n'
import { api } from '@/lib/api'
import { ClientEndpoints } from '~/components/client-endpoints'

describe('ClientEndpoints', () => {
  it('gives OpenAI-style clients /v1 and Claude clients the bare address', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: { server_address: 'https://api.example.com' },
      },
    })

    render(
      <QueryClientProvider client={new QueryClient()}>
        <ClientEndpoints />
      </QueryClientProvider>
    )

    expect(await screen.findByText('https://api.example.com/v1')).toBeVisible()
    expect(screen.getByText('https://api.example.com')).toBeVisible()
  })
})
