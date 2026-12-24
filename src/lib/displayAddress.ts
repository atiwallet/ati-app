import { activeAddress, loadNetwork } from './chain'
import { addressForNetwork } from './multiChainAddress'
import { getActiveVaultKind } from './session'
import { load } from './store'
import { vaultIsWatch, type Vault } from './vault'
import type { ChainKind, NetworkId } from './tokens'

function activeVault(): Vault | null {
  const kind = getActiveVaultKind() === 'decoy' ? 'decoy' : 'main'
  return load(kind) as Vault | null
}

export function walletDisplayAddress(networkId: NetworkId, kind: ChainKind): string {
  const vault = activeVault()
  if (vaultIsWatch(vault) && vault?.watchAddress && vault.watchKind) {
    if (vault.watchKind === 'evm' && kind === 'evm') return vault.watchAddress
    if (vault.watchKind === 'bitcoin' && kind === 'bitcoin') return vault.watchAddress
    if (vault.watchKind === 'solana' && kind === 'solana') return vault.watchAddress
    return ''
  }
  if (kind === 'evm') return activeAddress()
  const testnet = loadNetwork() === 'testnet'
  return addressForNetwork(networkId, testnet) ?? ''
}