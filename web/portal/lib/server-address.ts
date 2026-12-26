const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/**
 * The server reports `http://localhost:3000` until an administrator sets its
 * address, which no other computer can reach. The portal is served from the
 * same address as the API, so the browser's own address is right in that case.
 */
export function resolveServerAddress(
  configured: unknown,
  origin: string
): string {
  if (typeof configured !== 'string' || !URL.canParse(configured.trim())) {
    return origin
  }
  const address = configured.trim()
  if (LOOPBACK_HOSTS.has(new URL(address).hostname)) return origin
  return address.replace(/\/+$/, '')
}
