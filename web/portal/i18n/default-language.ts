// Imported before `@/i18n/config`: the portal opens in Chinese until the user
// picks another language, instead of following the browser language.
const LANGUAGE_STORAGE_KEY = 'i18nextLng'

try {
  if (!window.localStorage.getItem(LANGUAGE_STORAGE_KEY)) {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'zhCN')
  }
} catch {
  /* Storage can be blocked; language detection then uses the browser. */
}
