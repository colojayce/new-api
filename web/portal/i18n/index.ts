import i18n from '@/i18n/config'

import en from './en.json'
import zhCN from './zh.json'

// Portal-only copy lives here instead of `src/i18n/locales`, so merging
// upstream never conflicts with it. A key repeated here replaces its wording.
i18n.addResourceBundle('en', 'translation', en, true, true)
i18n.addResourceBundle('zhCN', 'translation', zhCN, true, true)

export default i18n
