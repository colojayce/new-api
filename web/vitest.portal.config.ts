import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { defineConfig, mergeConfig } from 'vitest/config'

import base from './vitest.config'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const merged = mergeConfig(
  base,
  defineConfig({
    resolve: { alias: { '~': path.resolve(__dirname, './portal') } },
  })
)

// mergeConfig concatenates arrays; the portal run covers only its own tests.
merged.test = { ...merged.test, include: ['portal/**/*.test.{ts,tsx}'] }

export default merged
