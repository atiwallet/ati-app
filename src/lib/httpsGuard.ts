export const HSTS_HEADER_VALUE = 'max-age=31536000; includeSubDomains; preload'
export const HSTS_HEADER_NAME = 'Strict-Transport-Security'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])

export function isLocalHost(hostname: string): boolean {
  return LOCAL_HOSTS.has(hostname) || hostname.endsWith('.localhost')
}

export function httpsUpgradeUrl(href: string): string | null {
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return null
  }
  if (url.protocol !== 'http:') return null
  if (isLocalHost(url.hostname)) return null
  url.protocol = 'https:'
  return url.toString()
}

export function enforceHttps(locationLike: { href: string; replace?: (url: string) => void } = window.location): string | null {
  const next = httpsUpgradeUrl(locationLike.href)
  if (!next) return null
  if (typeof locationLike.replace === 'function') locationLike.replace(next)
  return next
}

export function hstsHeaderConfigured(headersFile: string): boolean {
  return headersFile.includes(`${HSTS_HEADER_NAME}: ${HSTS_HEADER_VALUE}`)
    || headersFile.includes(`${HSTS_HEADER_NAME}:${HSTS_HEADER_VALUE}`)
}
