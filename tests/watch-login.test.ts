import { mnemonicToAccount } from 'viem/accounts'
import { beforeEach, describe, expect, it } from 'vitest'
import { deriveBitcoinBech32, deriveSolanaAddress } from '../src/lib/multiChainAddress'
import { activeAddress } from '../src/lib/chain'
import { walletDisplayAddress } from '../src/lib/displayAddress'
import { save } from '../src/lib/store'
import {
  createVaultFromMnemonic,
  createWatchVault,
  readMnemonic,
  readPrivateKey,
  unlock,
  unlockWatch,
  vaultIsWatch,
} from '../src/lib/vault'
import { parseWatchAddress } from '../src/lib/watchAddress'
import type { MnemonicSession } from '../src/lib/walletSession'

const OTHER_WALLET = 'legal winner thank year wave sausage worth useful legal winner thank yellow'
const ABANDON = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const PASSWORD = '1357'

const session: MnemonicSession = {
  mnemonic: ABANDON,
  passphrase: '',
  accountIndex: 0,
}

class MemoryStorage {
  #data = new Map<string, string>()
  get length() { return this.#data.size }
  clear() { this.#data.clear() }
  getItem(key: string) { return this.#data.has(key) ? this.#data.get(key)! : null }
  key(index: number) { return [...this.#data.keys()][index] ?? null }
  removeItem(key: string) { this.#data.delete(key) }
  setItem(key: string, value: string) { this.#data.set(key, String(value)) }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
})

beforeEach(() => {
  localStorage.clear()
})

describe('external recovery phrase login', () => {
  it('imports another wallet phrase and unlocks that wallet address', { timeout: 20000 }, async () => {
    const created = await createVaultFromMnemonic(OTHER_WALLET, PASSWORD, 0, 'pin4', 'en')
    const expected = mnemonicToAccount(OTHER_WALLET).address
    expect(created.vault.addr).toBe(expected)
    const account = await unlock(created.vault, PASSWORD)
    expect(account.address).toBe(expected)
    expect(await readMnemonic(created.vault, PASSWORD)).toBe(OTHER_WALLET)
  })
})

describe('watch-only wallet', () => {
  it('parses EVM, bitcoin, and solana addresses', () => {
    const evm = mnemonicToAccount(ABANDON).address
    const btc = deriveBitcoinBech32(session, false)
    const sol = deriveSolanaAddress(session)
    expect(parseWatchAddress(evm)?.kind).toBe('evm')
    expect(parseWatchAddress(btc)).toEqual({ kind: 'bitcoin', address: btc })
    expect(parseWatchAddress(sol)).toEqual({ kind: 'solana', address: sol })
    expect(parseWatchAddress('not-an-address')).toBeNull()
  })

  it('unlocks an EVM watch wallet without a signing key', { timeout: 20000 }, async () => {
    const watched = mnemonicToAccount(ABANDON).address
    const vault = await createWatchVault('evm', watched.toLowerCase(), PASSWORD, 'pin4')
    save('main', vault)
    expect(vaultIsWatch(vault)).toBe(true)
    expect(vault.addr).toBe(watched)
    expect(await unlockWatch(vault, PASSWORD)).toBe(watched)
    expect(activeAddress()).toBe(watched)
    expect(walletDisplayAddress('ethereum', 'evm')).toBe(watched)
    expect(walletDisplayAddress('bitcoin', 'bitcoin')).toBe('')
    await expect(unlock(vault, PASSWORD)).rejects.toThrow(/watch vault/)
    await expect(readMnemonic(vault, PASSWORD)).rejects.toThrow(/no mnemonic/)
    await expect(readPrivateKey(vault, PASSWORD)).rejects.toThrow(/no private key/)
    await expect(unlockWatch(vault, '0000')).rejects.toThrow()
  })

  it('stores a bitcoin watch address and keeps the EVM slot empty', { timeout: 20000 }, async () => {
    const btc = deriveBitcoinBech32(session, false)
    const vault = await createWatchVault('bitcoin', btc, PASSWORD, 'pin4')
    save('main', vault)
    expect(await unlockWatch(vault, PASSWORD)).toBe(btc)
    expect(walletDisplayAddress('bitcoin', 'bitcoin')).toBe(btc)
    expect(walletDisplayAddress('ethereum', 'evm')).toBe('')
    expect(activeAddress()).toBe('0x0000000000000000000000000000000000000000')
  })
})
