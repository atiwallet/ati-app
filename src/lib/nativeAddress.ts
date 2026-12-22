import { address as btcAddress, networks } from 'bitcoinjs-lib'
import { PublicKey } from '@solana/web3.js'

export function isValidSolanaAddress(value: string): boolean {
  const trimmed = value.trim()
  if (trimmed.length < 32 || trimmed.length > 44) return false
  try {
    const pk = new PublicKey(trimmed)
    return PublicKey.isOnCurve(pk.toBytes())
  } catch {
    return false
  }
}

export function isValidBitcoinAddress(value: string, testnet: boolean): boolean {
  const trimmed = value.trim()
  try {
    btcAddress.toOutputScript(trimmed, testnet ? networks.testnet : networks.bitcoin)
    return true
  } catch {
    return false
  }
}