export const VAULT_FACE_KEY = 'vault:face'

function canUseStorage() {
  return typeof localStorage !== 'undefined'
}

export function isVaultFaceDone() {
  return canUseStorage() && localStorage.getItem(VAULT_FACE_KEY) === '1'
}

export function markVaultFaceDone() {
  if (canUseStorage()) localStorage.setItem(VAULT_FACE_KEY, '1')
}
