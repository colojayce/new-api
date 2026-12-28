type MagpieSite = {
  name: string
  /** Where models are called, without `/v1`. */
  apiUrl: string
  /** The portal itself. */
  siteUrl: string
  /** As set by the administrator: a path here, or a full address. */
  logo: string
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
    anthropic: site.apiUrl,
  })
  // Magpie takes these over https only.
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
