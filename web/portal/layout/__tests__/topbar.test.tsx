import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from 'i18next'

import '~/i18n'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { SidebarProvider } from '@/components/ui/sidebar'
import { api } from '@/lib/api'
import { useNotificationStore } from '@/stores/notification-store'
import en from '~/i18n/en.json'
import { Topbar } from '~/layout/topbar'

const ANNOUNCEMENT = {
  id: 1,
  content: 'A new model is here',
  publishDate: '2026-12-31T00:00:00Z',
  type: 'default',
}

function renderTopbar(announcements: unknown[] = []) {
  const answers: Record<string, unknown> = {
    '/api/status': { announcements_enabled: true, announcements },
    '/api/notice': 'Join our group',
  }
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => ({
    data: { success: true, data: answers[url] ?? {} },
  }))
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <SidebarProvider>
          <Topbar />
        </SidebarProvider>
      ),
      notFoundComponent: () => null,
    }),
    history: createMemoryHistory({ initialEntries: ['/keys'] }),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
}

// The scroll area asks for it, and jsdom does not have it.
const getAnimationsDescriptor = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  'getAnimations'
)

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
    configurable: true,
    value: () => [],
  })
})

afterAll(() => {
  if (getAnimationsDescriptor) {
    Object.defineProperty(
      HTMLElement.prototype,
      'getAnimations',
      getAnimationsDescriptor
    )
    return
  }
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations')
})

beforeEach(async () => {
  localStorage.clear()
  useNotificationStore.setState({
    lastReadNotice: '',
    readAnnouncementKeys: [],
  })
  // The shared test setup starts i18next again without any wording.
  i18n.addResourceBundle('en', 'translation', en, true, true)
  await i18n.changeLanguage('en')
})

describe('Topbar', () => {
  it('leads back to the overview, not out to the site home page', async () => {
    renderTopbar()

    expect(
      await screen.findByRole('link', { name: 'Overview' })
    ).toHaveAttribute('href', '/dashboard/overview')
  })

  it('opens at the announcements while one is unread', async () => {
    const user = userEvent.setup()
    renderTopbar([ANNOUNCEMENT])

    // The notice and the announcement.
    await user.click(
      await screen.findByText('2', { selector: '[data-slot=badge]' })
    )

    expect(
      await screen.findByRole('tab', { name: 'Announcements' })
    ).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByText('A new model is here')).toBeVisible()
  })

  it('opens at the notice when every announcement has been read', async () => {
    const user = userEvent.setup()
    useNotificationStore.setState({ readAnnouncementKeys: ['id:1'] })
    renderTopbar([ANNOUNCEMENT])

    await user.click(
      await screen.findByText('1', { selector: '[data-slot=badge]' })
    )

    expect(await screen.findByRole('tab', { name: 'Notice' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
  })
})
