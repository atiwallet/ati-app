import { isVaultFaceDone } from './vaultFace'

/** Skip face + progress ceremony on later tunnel entries in the same app session. */
let ceremonySatisfied = false

export function markVaultCeremonySatisfied() {
  ceremonySatisfied = true
}

export function shouldSkipVaultCeremony() {
  return ceremonySatisfied || isVaultFaceDone()
}

export function clearVaultTunnelSession() {
  ceremonySatisfied = false
}