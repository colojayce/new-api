import type { CurrencyConfig } from '@/stores/system-config-store'

type MagpieSite = {
  name: string
  /** Where models are called, without `/v1`. */
  apiUrl: string
  /** The portal itself. */
  siteUrl: string
  /** As set by the administrator: a path here, or a full address. */
  logo: string
  currency: CurrencyConfig
}

/**
 * Where Magpie finds the account's balance in the reply of `/api/usage/token/`.
 * It knows only `$` and `¥`, so other ways of showing amounts get none.
 */
function balancePath(currency: CurrencyConfig): string | undefined {
  const amount = `data.user_quota.total_available / ${currency.quotaPerUnit}`
  if (currency.quotaDisplayType === 'USD') return `$ ${amount}`
  if (currency.quotaDisplayType === 'CNY') {
    return `¥ ${amount} * ${currency.usdExchangeRate}`
  }
  return undefined
}

/**
 * Opens Magpie with this portal filled in, shown with its logo and links back
 * here. The key is left out for the person to paste in Magpie: the link stays
 * in the browser's history.
 */
export function buildMagpieLink(site: MagpieSite): string {
  const params = new URLSearchParams({
    name: site.name,
    chat: `${site.apiUrl}/v1`,
    responses: `${site.apiUrl}/v1`,
    anthropic: site.apiUrl,
  })
  const balance = balancePath(site.currency)
  if (balance && site.apiUrl.startsWith('https://')) {
    params.set('balance', `${site.apiUrl}/api/usage/token/`)
    params.set('balance_path', balance)
  }
  // Magpie takes these over https only, like the balance.
  if (site.siteUrl.startsWith('https://')) {
    params.set('website', site.siteUrl)
    params.set('keys', `${site.siteUrl}/keys`)
  }
  if (site.logo && URL.canParse(site.logo, site.siteUrl)) {
    const icon = new URL(site.logo, site.siteUrl)
    if (icon.protocol === 'https:') params.set('icon', icon.href)
  }
  return `https://usemagpie.ai/import#${params}`
}
