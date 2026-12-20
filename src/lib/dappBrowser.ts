export const DAPP_DOMAIN_WHITELIST = Object.freeze([
  'atiwallet.app',
  'www.atiwallet.app',
  'api.atiwallet.app',
  'app.atiwallet.app',
])

export const DOMAIN_BAR_LOCK = Object.freeze({
  hideable: false,
  collapsible: false,
  scrollableAway: false,
})

export type DomainTrust = 'verified' | 'unverified'

export function parseBrowserUrl(input: string): URL | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  try {
    const withProtocol = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`
    const url = new URL(withProtocol)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    return url
  } catch {
    return null
  }
}

export function fullDomainOf(input: string): string {
  const url = parseBrowserUrl(input)
  return url ? url.host : input.trim()
}

export function isWhitelistedDomain(input: string): boolean {
  const host = fullDomainOf(input).toLowerCase()
  return DAPP_DOMAIN_WHITELIST.some(item => host === item)
}

export function domainTrust(input: string): DomainTrust {
  return isWhitelistedDomain(input) ? 'verified' : 'unverified'
}

export function needsFirstInteractionConfirm(input: string, confirmedHosts: Iterable<string>): boolean {
  if (isWhitelistedDomain(input)) return false
  const host = fullDomainOf(input).toLowerCase()
  for (const item of confirmedHosts) {
    if (item.toLowerCase() === host) return false
  }
  return true
}
