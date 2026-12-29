// Imported before `@/i18n/config`, which would pick from every language of the
// shared pages. Portal copy exists in Chinese and English only, so the first
// visit opens in Chinese for a Chinese browser and in English for any other.
const LANGUAGE_STORAGE_KEY = 'i18nextLng'

try {
  if (!window.localStorage.getItem(LANGUAGE_STORAGE_KEY)) {
    const chinese = /^zh\b/i.test(window.navigator.language)
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, chinese ? 'zhCN' : 'en')
  }
} catch {
  /* Storage can be blocked; language detection then uses the browser. */
}
