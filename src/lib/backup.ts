export type VaultKind = 'main' | 'safe'

const doneKey = (kind: VaultKind) => `vault:${kind}:backup`
const needsKey = (kind: VaultKind) => `vault:${kind}:needs-backup`
const a2hsKey = 'vault:main:a2hs'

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

export function markA2hsRequired() {
  localStorage.setItem(a2hsKey, 'required')
}

export function a2hsRequired() {
  return localStorage.getItem(a2hsKey) === 'required'
}

export function clearA2hsRequired() {
  localStorage.removeItem(a2hsKey)
}
