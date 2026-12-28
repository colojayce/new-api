import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { defineConfig, loadEnv } from '@rsbuild/core'
import { pluginReact } from '@rsbuild/plugin-react'
import { pluginTailwindcss } from '@rsbuild/plugin-tailwindcss'
import { tanstackRouter } from '@tanstack/router-plugin/rspack'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Employee portal: a second entry that reuses `src/` and only adds `portal/`.
export default defineConfig(({ envMode }) => {
  const env = loadEnv({ mode: envMode, prefixes: ['VITE_'] })
  const serverUrl =
    process.env.VITE_REACT_APP_SERVER_URL ||
    env.rawPublicVars.VITE_REACT_APP_SERVER_URL ||
    'http://localhost:3000'
  const isProd = envMode === 'production'

  return {
    plugins: [pluginReact(), pluginTailwindcss({ optimize: false })],
    source: {
      entry: { index: './portal/main.tsx' },
      define: {
        'import.meta.env.VITE_PORTAL_SOURCE_URL': JSON.stringify(
          process.env.VITE_PORTAL_SOURCE_URL ?? ''
        ),
        'import.meta.env.VITE_PORTAL_API_URL': JSON.stringify(
          process.env.VITE_PORTAL_API_URL ?? ''
        ),
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '~': path.resolve(__dirname, './portal'),
      },
    },
    html: {
      template: './portal/index.html',
    },
    server: {
      // The portal's own icon; the admin interface keeps the one in `public/`.
      publicDir: { name: 'portal/public' },
      host: '127.0.0.1',
      port: 5180,
      proxy: Object.fromEntries(
        ['/api', '/v1', '/pg'].map((key) => [
          key,
          { target: serverUrl, changeOrigin: true },
        ])
      ),
    },
    output: {
      minify: isProd,
      distPath: { root: 'build/portal' },
    },
    performance: { removeConsole: isProd ? ['log'] : false, buildCache: false },
    tools: {
      rspack: {
        plugins: [
          tanstackRouter({
            target: 'react',
            routesDirectory: './portal/routes',
            generatedRouteTree: './portal/routeTree.gen.ts',
            autoCodeSplitting: isProd,
          }),
        ],
      },
    },
  }
})
