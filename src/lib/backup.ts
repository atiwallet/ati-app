export type VaultKind = 'main' | 'safe' | 'decoy'

const doneKey = (kind: VaultKind) => `vault:${kind}:backup`
const needsKey = (kind: VaultKind) => `vault:${kind}:needs-backup`

export function markNeedsBackup(kind: VaultKind) {
  localStorage.setItem(needsKey(kind), '1')
}

export function needsBackup(kind: VaultKind) {
  return localStorage.getItem(needsKey(kind)) === '1'
}

export function isBackupDone(kind: VaultKind) {
  return localStorage.getItem(doneKey(kind)) === '1'
}

export function markBackupDone(kind: VaultKind) {
  localStorage.setItem(doneKey(kind), '1')
}
