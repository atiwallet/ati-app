/** In-memory mnemonic used for non-EVM signing (cleared on lock). */
export type MnemonicSession = {
  mnemonic: string
  passphrase: string
  accountIndex: number
}

let session: MnemonicSession | null = null

export function setMnemonicSession(next: MnemonicSession | null) {
  session = next
}

export function getMnemonicSession(): MnemonicSession | null {
  return session
}

export function hasMnemonicSession(): boolean {
  return session != null
}

export function clearMnemonicSession() {
  session = null
}