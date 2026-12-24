import { getAddress, isAddress } from 'viem'
import { isValidBitcoinAddress, isValidSolanaAddress } from './nativeAddress'
import type { WatchKind } from './vault'

export type WatchTarget = {
  kind: WatchKind
  address: string
}

export function parseWatchAddress(input: string): WatchTarget | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  if (isAddress(trimmed)) {
    return { kind: 'evm', address: getAddress(trimmed) }
  }
  if (isValidBitcoinAddress(trimmed, false) || isValidBitcoinAddress(trimmed, true)) {
    return { kind: 'bitcoin', address: trimmed }
  }
  if (isValidSolanaAddress(trimmed)) {
    return { kind: 'solana', address: trimmed }
  }
  return null
}
