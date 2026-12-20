import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'node:test'
import { mnemonicToAccount } from 'viem/accounts'
import { mnemonicToSeedSync } from '@scure/bip39'
import { createDecoyVault, loadDecoy, loadMainVault } from '../src/lib/decoy.ts'
import { passphraseConfirmationsMatch, passphraseReady } from '../src/lib/passphrase.ts'
import { createSafe, peekSafeAddressFromMnemonic, readSafeMnemonic } from '../src/lib/safe.ts'
import {
  combineMnemonic,
  combineShares,
  parseShare,
  ShamirError,
  splitMnemonic,
  tamperShare,
} from '../src/lib/shamir.ts'
import { load, save } from '../src/lib/store.ts'
import {
  createVault,
  createVaultFromMnemonic,
  deriveMnemonicAddress,
  unlock,
  vaultHasPassphrase,
  vaultIsDecoy,
} from '../src/lib/vault.ts'

const MNEMONIC = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const PASSWORD = 'pw123456'
const PASSPHRASE = 'thirteenth-word'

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

describe('item 16 BIP39 passphrase', () => {
  test('default OFF creates a vault identical to the legacy no-passphrase derivation', async () => {
    assert.equal(passphraseReady(false, ['', '', '']), true)
    const created = await createVaultFromMnemonic(MNEMONIC, PASSWORD, 0, 'password', 'en')
    save('main', created.vault)
    assert.equal(vaultHasPassphrase(created.vault), false)
    assert.equal(created.vault.hasPassphrase, undefined)
    assert.equal(created.vault.ppCt, undefined)
    const legacy = mnemonicToAccount(MNEMONIC).address
    assert.equal(created.vault.addr, legacy)
    const account = await unlock(created.vault, PASSWORD)
    assert.equal(account.address, legacy)
  })

  test('ON requires three exact confirmations and rejects any mismatch', () => {
    assert.equal(passphraseConfirmationsMatch([PASSPHRASE, PASSPHRASE, PASSPHRASE]), true)
    assert.equal(passphraseReady(true, [PASSPHRASE, PASSPHRASE, PASSPHRASE]), true)
    assert.equal(passphraseReady(true, [PASSPHRASE, PASSPHRASE, 'other']), false)
    assert.equal(passphraseReady(true, [PASSPHRASE, 'other', PASSPHRASE]), false)
    assert.equal(passphraseReady(true, ['', '', '']), false)
    assert.equal(passphraseReady(true, [PASSPHRASE, PASSPHRASE]), false)
  })

  test('passphrase changes the derived seed and address', async () => {
    const plainSeed = Buffer.from(mnemonicToSeedSync(MNEMONIC)).toString('hex')
    const passSeed = Buffer.from(mnemonicToSeedSync(MNEMONIC, PASSPHRASE)).toString('hex')
    assert.notEqual(plainSeed, passSeed)

    const plain = await createVaultFromMnemonic(MNEMONIC, PASSWORD, 0, 'password', 'en')
    const locked = await createVaultFromMnemonic(MNEMONIC, PASSWORD, 0, 'password', 'en', PASSPHRASE)
    assert.equal(vaultHasPassphrase(locked.vault), true)
    assert.notEqual(plain.vault.addr, locked.vault.addr)
    assert.equal(locked.vault.addr, deriveMnemonicAddress(MNEMONIC, PASSPHRASE))
    assert.equal(locked.vault.addr, mnemonicToAccount(MNEMONIC, { passphrase: PASSPHRASE }).address)
    const unlocked = await unlock(locked.vault, PASSWORD)
    assert.equal(unlocked.address, locked.vault.addr)
  })
})

describe('item 17 Shamir 2-of-3', () => {
  test('export produces 3 distinct framed shares and every pair restores the mnemonic', () => {
    const shares = splitMnemonic(MNEMONIC)
    assert.equal(shares.length, 3)
    assert.equal(new Set(shares).size, 3)
    for (const [index, share] of shares.entries()) {
      const parsed = parseShare(share)
      assert.equal(parsed.version, 1)
      assert.equal(parsed.index, index + 1)
      assert.match(share, /^ATI-SSS-v1:[123]:[0-9a-f]+:[0-9a-f]{16}$/)
    }
    assert.equal(combineMnemonic([shares[0], shares[1]]), MNEMONIC)
    assert.equal(combineMnemonic([shares[0], shares[2]]), MNEMONIC)
    assert.equal(combineMnemonic([shares[1], shares[2]]), MNEMONIC)
  })

  test('single share, duplicate share, and corrupted share fail with a clear error', () => {
    const shares = splitMnemonic(MNEMONIC)
    assert.throws(() => combineMnemonic([shares[0]]), (error: unknown) => {
      assert.equal(error instanceof ShamirError, true)
      assert.equal((error as ShamirError).code, 'threshold')
      return true
    })
    assert.throws(() => combineShares([shares[1]]), (error: unknown) => {
      assert.equal((error as ShamirError).code, 'threshold')
      return true
    })
    assert.throws(() => combineMnemonic([shares[2]]), (error: unknown) => {
      assert.equal((error as ShamirError).code, 'threshold')
      return true
    })
    assert.throws(() => combineMnemonic([shares[0], shares[0]]), (error: unknown) => {
      assert.equal((error as ShamirError).code, 'duplicate')
      return true
    })
    const checksumBroken = shares[1].replace(/:[0-9a-f]{16}$/, ':ffffffffffffffff')
    assert.throws(() => combineMnemonic([shares[0], checksumBroken]), (error: unknown) => {
      assert.equal((error as ShamirError).code, 'checksum')
      return true
    })
    const payloadBroken = tamperShare(shares[2])
    assert.throws(() => combineMnemonic([shares[0], payloadBroken]), (error: unknown) => {
      assert.equal(error instanceof ShamirError, true)
      return true
    })
  })
})

describe('item 18 decoy wallet', () => {
  test('decoy vault uses independent entropy, a distinct address, and isDecoy metadata', async () => {
    const main = await createVault(PASSWORD, 0, 'password', 'en')
    save('main', main.vault)
    await createSafe(PASSWORD)
    const safeMnemonic = await readSafeMnemonic(PASSWORD)
    const safeAddr = peekSafeAddressFromMnemonic(safeMnemonic)
    const decoy = await createDecoyVault(PASSWORD, 'password', 'en')
    const stored = loadDecoy()
    const storedMain = loadMainVault()

    assert.equal(vaultIsDecoy(decoy.vault), true)
    assert.equal(stored?.isDecoy, true)
    assert.equal(storedMain?.isDecoy, undefined)
    assert.notEqual(decoy.mnemonic, main.mnemonic)
    assert.notEqual(decoy.mnemonic, safeMnemonic)
    assert.notEqual(decoy.vault.addr.toLowerCase(), main.vault.addr.toLowerCase())
    assert.notEqual(decoy.vault.addr.toLowerCase(), safeAddr.toLowerCase())
    assert.equal(storedMain?.addr, main.vault.addr)
    assert.equal((load('main') as { addr: string }).addr, main.vault.addr)
    const unlocked = await unlock(decoy.vault, PASSWORD)
    assert.equal(unlocked.address, decoy.vault.addr)
  })
})
