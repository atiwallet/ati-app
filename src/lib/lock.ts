import type { Account } from 'viem'
import { clearMnemonicSession } from './walletSession'
import { clearActiveVaultKind, setActiveVaultKind, type ActiveVaultKind } from './session'

let account: Account | null = null

export function getAccount() {
  return account
}

export function setAccount(a: Account, kind: ActiveVaultKind = 'main') {
  account = a
  setActiveVaultKind(kind)
}

export function clearAccount() {
  account = null
  clearMnemonicSession()
  clearActiveVaultKind()
}
