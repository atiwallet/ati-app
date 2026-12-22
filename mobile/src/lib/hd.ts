import { mnemonicToAccount } from 'viem/accounts'
import { normalizeMnemonic } from './mnemonic'

export function deriveEthAddress(mnemonic: string): `0x${string}` {
  return mnemonicToAccount(normalizeMnemonic(mnemonic)).address
}
