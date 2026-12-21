export type VaultLogKind = 'enter' | 'transfer' | 'settings'

export type VaultLogEntry = {
  at: number
  kind: VaultLogKind
}

export const VAULT_LOG_KEY = 'vault:security-log'

function canUseStorage() {
  return typeof localStorage !== 'undefined'
}

export function readVaultLog(): VaultLogEntry[] {
  if (!canUseStorage()) return []
  try {
    const raw = localStorage.getItem(VAULT_LOG_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((row): row is VaultLogEntry => {
      if (!row || typeof row !== 'object') return false
      const item = row as VaultLogEntry
      return typeof item.at === 'number' && (item.kind === 'enter' || item.kind === 'transfer' || item.kind === 'settings')
    })
  } catch {
    return []
  }
}

export function appendVaultLog(kind: VaultLogKind, at = Date.now()): VaultLogEntry[] {
  const next = [...readVaultLog(), { at, kind }]
  if (canUseStorage()) localStorage.setItem(VAULT_LOG_KEY, JSON.stringify(next))
  return next
}

export function clearVaultLog() {
  if (canUseStorage()) localStorage.removeItem(VAULT_LOG_KEY)
}

export function formatVaultLogTime(at: number, locale = 'zh-CN') {
  return new Date(at).toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}
