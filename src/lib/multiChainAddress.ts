import * as ecc from '@bitcoinerlab/secp256k1'
import { HDKey } from '@scure/bip32'
import { mnemonicToSeedSync } from '@scure/bip39'
import { ed25519 } from '@noble/curves/ed25519.js'
import { initEccLib, networks, payments } from 'bitcoinjs-lib'
import bs58 from 'bs58'
import { derivePath } from 'ed25519-hd-key'
import { bytesToHex } from 'viem'
import type { MnemonicSession } from './walletSession'
import { getMnemonicSession } from './walletSession'

initEccLib(ecc)

export function bitcoinDerivationPath(accountIndex: number, testnet: boolean): string {
  const coin = testnet ? 1 : 0
  return `m/84'/${coin}'/0'/0/${accountIndex}`
}

export function solanaDerivationPath(accountIndex: number): string {
  return `m/44'/501'/${accountIndex}'/0'`
}

export function deriveBitcoinBech32(session: MnemonicSession, testnet: boolean): string {
  const seed = mnemonicToSeedSync(session.mnemonic, session.passphrase)
  const root = HDKey.fromMasterSeed(seed)
  const path = bitcoinDerivationPath(session.accountIndex, testnet)
  const child = root.derive(path)
  if (!child.publicKey) throw new Error('no bitcoin public key')
  const network = testnet ? networks.testnet : networks.bitcoin
  const { address } = payments.p2wpkh({ pubkey: child.publicKey, network })
  if (!address) throw new Error('bitcoin address encode failed')
  return address
}

export function deriveSolanaAddress(session: MnemonicSession): string {
  const seed = mnemonicToSeedSync(session.mnemonic, session.passphrase)
  const path = solanaDerivationPath(session.accountIndex)
  const { key } = derivePath(path, bytesToHex(seed).replace(/^0x/, ''))
  const publicKey = ed25519.getPublicKey(key)
  return bs58.encode(publicKey)
}

export function addressForNetwork(networkId: string, testnet: boolean): string | null {
  const session = getMnemonicSession()
  if (!session) return null
  if (networkId === 'bitcoin') return deriveBitcoinBech32(session, testnet)
  if (networkId === 'solana') return deriveSolanaAddress(session)
  return null
}