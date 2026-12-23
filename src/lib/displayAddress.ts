import { activeAddress, loadNetwork } from './chain'
import { addressForNetwork } from './multiChainAddress'
import type { ChainKind, NetworkId } from './tokens'

export function walletDisplayAddress(networkId: NetworkId, kind: ChainKind): string {
  if (kind === 'evm') return activeAddress()
  const testnet = loadNetwork() === 'testnet'
  return addressForNetwork(networkId, testnet) ?? ''
}