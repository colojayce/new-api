export type IntegrationExample = {
  id: string
  label: string
  language: string
  code: string
}

const KEY_PLACEHOLDER = 'YOUR_API_KEY'

export function buildIntegrationExamples(
  origin: string,
  model: string
): IntegrationExample[] {
  const baseUrl = `${origin}/v1`

  return [
    {
      id: 'curl',
      label: 'cURL',
      language: 'bash',
      code: `curl ${baseUrl}/chat/completions \\
  -H "Authorization: Bearer ${KEY_PLACEHOLDER}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${model}",
    "stream": true,
    "messages": [{"role": "user", "content": "你好"}]
  }'`,
    },
    {
      id: 'python',
      label: 'Python',
      language: 'python',
      code: `from openai import OpenAI

client = OpenAI(
    base_url="${baseUrl}",
    api_key="${KEY_PLACEHOLDER}",
)

stream = client.chat.completions.create(
    model="${model}",
    messages=[{"role": "user", "content": "你好"}],
    stream=True,
)
for chunk in stream:
    if chunk.choices:
        print(chunk.choices[0].delta.content or "", end="")`,
    },
    {
      id: 'node',
      label: 'Node.js',
      language: 'typescript',
      code: `import OpenAI from 'openai'

const client = new OpenAI({
  baseURL: '${baseUrl}',
  apiKey: '${KEY_PLACEHOLDER}',
})

const stream = await client.chat.completions.create({
  model: '${model}',
  messages: [{ role: 'user', content: '你好' }],
  stream: true,
})
for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? '')
}`,
    },
    {
      id: 'claude-code',
      label: 'Claude Code',
      language: 'bash',
      code: `export ANTHROPIC_BASE_URL="${origin}"
export ANTHROPIC_AUTH_TOKEN="${KEY_PLACEHOLDER}"
claude --model "${model}"`,
    },
  ]
}
