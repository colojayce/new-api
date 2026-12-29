import { api } from '@/lib/api'

/** Names of models as the upstream knows them, which users did not ask for. */
const UPSTREAM_FIELDS = [
  'response_model',
  'is_model_mapped',
  'upstream_model_name',
]

/** Works on an object, or on one stored as text, and keeps its form. */
function withoutUpstreamModel(value: unknown): unknown {
  if (typeof value === 'string') {
    if (!UPSTREAM_FIELDS.some((field) => value.includes(field))) return value
    try {
      return JSON.stringify(withoutUpstreamModel(JSON.parse(value)))
    } catch {
      return ''
    }
  }
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).filter(([key]) => !UPSTREAM_FIELDS.includes(key))
  )
}

/**
 * Call and task logs name the model the upstream was asked for and the one it
 * answered with. Drop them as they arrive, so no reused view can show them.
 * This only hides them: the response the browser receives still has them.
 */
export function installLogPolicy(): void {
  api.interceptors.response.use((response) => {
    const items = response.data?.data?.items
    if (
      /^\/api\/(log|task)\/self/.test(response.config.url ?? '') &&
      Array.isArray(items)
    ) {
      for (const item of items) {
        if (item.other) item.other = withoutUpstreamModel(item.other)
        if (item.properties) {
          item.properties = withoutUpstreamModel(item.properties)
        }
      }
    }
    return response
  })
}
