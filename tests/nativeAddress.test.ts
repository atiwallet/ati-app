import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  bitcoinDerivationPath,
  deriveBitcoinBech32,
  deriveSolanaAddress,
  solanaDerivationPath,
} from '../src/lib/multiChainAddress.ts'
import type { MnemonicSession } from '../src/lib/walletSession.ts'

const session: MnemonicSession = {
  mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
  passphrase: '',
  accountIndex: 0,
}

describe('multi-chain addresses', () => {
  it('uses expected derivation paths', () => {
    assert.equal(solanaDerivationPath(0), "m/44'/501'/0'/0'")
    assert.equal(bitcoinDerivationPath(0, false), "m/84'/0'/0'/0/0")
    assert.equal(bitcoinDerivationPath(0, true), "m/84'/1'/0'/0/0")
  })

  it('derives stable mainnet bitcoin and solana addresses', () => {
    const btc = deriveBitcoinBech32(session, false)
    const sol = deriveSolanaAddress(session)
    assert.match(btc, /^bc1/)
    assert.equal(sol.length >= 32 && sol.length <= 44, true)
    assert.equal(deriveBitcoinBech32(session, false), btc)
    assert.equal(deriveSolanaAddress(session), sol)
  })
})