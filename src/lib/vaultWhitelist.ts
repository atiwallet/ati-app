import { loadPro } from './ui'

export const VAULT_WHITELIST_KEY = 'vault:whitelist'

function canUseStorage() {
  return typeof localStorage !== 'undefined'
}

export function loadWhitelist(): string[] {
  if (!canUseStorage()) return []
  try {
    const raw = localStorage.getItem(VAULT_WHITELIST_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
  } catch {
    return []
  }
}

export function saveWhitelist(rows: string[]) {
  const unique = [...new Set(rows.map(item => item.trim()).filter(Boolean))]
  if (canUseStorage()) localStorage.setItem(VAULT_WHITELIST_KEY, JSON.stringify(unique))
  return unique
}

export function addWhitelistAddress(address: string) {
  const next = address.trim()
  if (!next) return loadWhitelist()
  const current = loadWhitelist()
  if (current.some(item => item.toLowerCase() === next.toLowerCase())) return current
  if (!loadPro() && current.length >= 3) return current
  return saveWhitelist([...current, next])
}

export function whitelistComplete() {
  return loadWhitelist().length > 0
}
