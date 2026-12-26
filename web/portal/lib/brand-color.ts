export const DEFAULT_BRAND_COLOR = '#a99cff'

// Lightened where needed to stay visible on near-black.
const BRANDS: Array<[pattern: RegExp, color: string]> = [
  [/claude|anthropic/i, '#e08a6b'],
  [/openai|gpt|\bo[1-9]\b|dall-?e|whisper/i, '#4cc2a0'],
  [/gemini|google|vertex|gemma|imagen|veo/i, '#6ea8ff'],
  [/deepseek/i, '#7b93ff'],
  [/qwen|alibaba|bailian|tongyi/i, '#9a86ff'],
  [/moonshot|kimi/i, '#8fb8d8'],
  [/zhipu|chatglm|\bglm/i, '#6f8dff'],
  [/doubao|volc|bytedance|seed/i, '#5cc8e8'],
  [/minimax|hailuo|abab/i, '#f2708a'],
  [/mistral|mixtral/i, '#ff9457'],
  [/meta|llama/i, '#5aa9ff'],
  [/grok|xai/i, '#d5d5de'],
  [/hunyuan|tencent/i, '#5ab0ff'],
]

type BrandedModel = {
  model_name: string
  icon?: string
  vendor_icon?: string
  vendor_name?: string
}

/** Brand accent for a model. Decorative: names always carry the identity. */
export function brandColor(model: BrandedModel): string {
  const hints = [
    model.icon,
    model.vendor_icon,
    model.vendor_name,
    model.model_name,
  ]
  for (const hint of hints) {
    const brand = hint && BRANDS.find(([pattern]) => pattern.test(hint))
    if (brand) return brand[1]
  }
  return DEFAULT_BRAND_COLOR
}
