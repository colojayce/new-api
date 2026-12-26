import { describe, expect, it, vi } from 'vitest'

import { PORTAL_NAV_GROUPS } from '~/layout/navigation'
import { routeTree } from '~/routeTree.gen'

function collectPaths(route: unknown, paths = new Set<string>()): Set<string> {
  const node = route as {
    options?: { id?: string; path?: string }
    children?: Record<string, unknown> | unknown[]
  }
  if (node.options?.path) {
    paths.add(`/${node.options.path.replaceAll(/^\/|\/$/g, '')}`)
  }
  for (const child of Object.values(node.children ?? {})) {
    collectPaths(child, paths)
  }
  return paths
}

// The chart library's ESM build does not load in Node; routes do not need it.
vi.mock('@visactor/react-vchart', () => ({ VChart: () => null }))
vi.mock('@visactor/vchart', () => ({ ThemeManager: {} }))

describe('portal navigation', () => {
  it('only links to routes the portal serves', () => {
    const served = [...collectPaths(routeTree)].map((path) =>
      path.replace(/\/\$[^/]+$/, '')
    )

    for (const item of PORTAL_NAV_GROUPS.flatMap((group) => group.items)) {
      const servedByPortal = served.some(
        (path) => item.url === path || item.url.startsWith(`${path}/`)
      )
      expect(servedByPortal, item.url).toBe(true)
    }
  })
})
