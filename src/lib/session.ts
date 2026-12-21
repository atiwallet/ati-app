export type ActiveVaultKind = 'main' | 'decoy'

let activeKind: ActiveVaultKind = 'main'

export function setActiveVaultKind(kind: ActiveVaultKind) {
  activeKind = kind
}

export function getActiveVaultKind(): ActiveVaultKind {
  return activeKind
}

export function clearActiveVaultKind() {
  activeKind = 'main'
}
