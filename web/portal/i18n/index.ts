import i18n from '@/i18n/config'
import { toIntlLocale } from '@/i18n/languages'

import en from './en.json'
import zhCN from './zh.json'

// Portal-only copy lives here instead of `src/i18n/locales`, so merging
// upstream never conflicts with it. A key repeated here replaces its wording.
i18n.addResourceBundle('en', 'translation', en, true, true)
i18n.addResourceBundle('zhCN', 'translation', zhCN, true, true)

// Screen readers, hyphenation and browser translation go by this.
function markDocumentLanguage(language: string): void {
  document.documentElement.lang = toIntlLocale(language) ?? language
}
markDocumentLanguage(i18n.language)
i18n.on('languageChanged', markDocumentLanguage)

export default i18n
