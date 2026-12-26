import { describe, expect, it } from 'vitest'

import { buildIntegrationExamples } from '~/pages/guide/integration-examples'

const examples = buildIntegrationExamples(
  'https://ai.example.com',
  'demo-model'
)
const codeFor = (id: string) =>
  examples.find((example) => example.id === id)?.code ?? ''

describe('buildIntegrationExamples', () => {
  it('points OpenAI-compatible clients at the /v1 base URL', () => {
    expect(codeFor('python')).toContain('https://ai.example.com/v1')
    expect(codeFor('node')).toContain('https://ai.example.com/v1')
    expect(codeFor('curl')).toContain(
      'https://ai.example.com/v1/chat/completions'
    )
  })

  it('points Claude Code at the origin because it appends /v1 itself', () => {
    expect(codeFor('claude-code')).toContain(
      'ANTHROPIC_BASE_URL="https://ai.example.com"'
    )
  })

  it('uses streaming so long answers survive proxy timeouts', () => {
    for (const id of ['curl', 'python', 'node']) {
      expect(codeFor(id), id).toMatch(/"?stream"?\s*[:=]\s*(true|True)/)
    }
  })

  it('uses the selected model and never a real key', () => {
    for (const example of examples) {
      expect(example.code, example.id).not.toMatch(/sk-[A-Za-z0-9]{8,}/)
    }
    expect(codeFor('python')).toContain('demo-model')
  })
})
