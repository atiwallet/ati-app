import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it } from 'vitest'
import { generateMnemonic } from '@scure/bip39'
import { wordlist as english } from '@scure/bip39/wordlists/english.js'
import { isBackupDone, needsBackup } from '../src/lib/backup'
import { createSafe, readSafeMnemonic } from '../src/lib/safe'
import { save } from '../src/lib/store'
import { createVaultFromMnemonic, readMnemonic } from '../src/lib/vault'
import {
  importExistingSafeMnemonic,
  inspectEnglishVaultMnemonic,
  mnemonicDuplicatesMainWallet,
  validateVaultMnemonicImport,
  vaultImportRequiresBackup,
} from '../src/lib/vaultMnemonicImport'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const MAIN_MNEMONIC = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'
const VAULT_MNEMONIC_12 = 'legal winner thank year wave sausage worth useful legal winner thank yellow'
const VAULT_MNEMONIC_24 = generateMnemonic(english, 256)
const PASSWORD = 'pw123456'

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

function readSrc(relativePath: string) {
  return readFileSync(join(root, relativePath), 'utf8')
}

beforeEach(() => {
  localStorage.clear()
})

describe('Quantum Vault existing mnemonic validation', () => {
  it('accepts valid 12-word and 24-word English BIP39 mnemonics', () => {
    const twelve = inspectEnglishVaultMnemonic(VAULT_MNEMONIC_12)
    const twentyFour = inspectEnglishVaultMnemonic(VAULT_MNEMONIC_24)
    expect(twelve.ok).toBe(true)
    expect(twentyFour.ok).toBe(true)
    if (twelve.ok) expect(twelve.words).toHaveLength(12)
    if (twentyFour.ok) expect(twentyFour.words).toHaveLength(24)
    expect(validateVaultMnemonicImport(`  ${VAULT_MNEMONIC_12.toUpperCase()}  `).ok).toBe(true)
  })

  it('rejects a single-word typo and a bad checksum', () => {
    const typo = VAULT_MNEMONIC_12.replace('yellow', 'yellov')
    const typoResult = inspectEnglishVaultMnemonic(typo)
    expect(typoResult.ok).toBe(false)
    if (!typoResult.ok) expect(typoResult.code).toBe('word')

    const badChecksum = VAULT_MNEMONIC_12.replace('yellow', 'abandon')
    const checksumResult = inspectEnglishVaultMnemonic(badChecksum)
    expect(checksumResult.ok).toBe(false)
    if (!checksumResult.ok) expect(checksumResult.code).toBe('checksum')
  })

  it('rejects a mnemonic that matches the main wallet seed', { timeout: 20000 }, async () => {
    const created = await createVaultFromMnemonic(MAIN_MNEMONIC, PASSWORD, 0, 'password', 'en')
    save('main', created.vault)
    expect(mnemonicDuplicatesMainWallet(MAIN_MNEMONIC, MAIN_MNEMONIC)).toBe(true)
    expect(mnemonicDuplicatesMainWallet(`  ${MAIN_MNEMONIC.toUpperCase()}  `)).toBe(true)
    const rejected = validateVaultMnemonicImport(MAIN_MNEMONIC, await readMnemonic(created.vault, PASSWORD))
    expect(rejected.ok).toBe(false)
    if (!rejected.ok) expect(rejected.code).toBe('duplicate')
    expect(validateVaultMnemonicImport(VAULT_MNEMONIC_12).ok).toBe(true)
  })

  it('still requires the mandatory backup verification step after existing-mnemonic input', { timeout: 30000 }, async () => {
    const created = await createVaultFromMnemonic(MAIN_MNEMONIC, PASSWORD, 0, 'password', 'en')
    save('main', created.vault)
    await createSafe(PASSWORD)

    expect(vaultImportRequiresBackup()).toBe(true)
    const imported = await importExistingSafeMnemonic(PASSWORD, VAULT_MNEMONIC_12)
    expect(imported.ok).toBe(true)
    if (imported.ok) {
      expect(imported.requiresBackup).toBe(true)
      expect(imported.phrase).toBe(VAULT_MNEMONIC_12)
    }
    expect(await readSafeMnemonic(PASSWORD)).toBe(VAULT_MNEMONIC_12)
    expect(needsBackup('safe')).toBe(true)
    expect(isBackupDone('safe')).toBe(false)

    const importPage = readSrc('src/pages/VaultMnemonicImport.tsx')
    expect(importPage.includes('MnemonicBackup')).toBe(true)
    expect(importPage.includes('forced={vaultImportRequiresBackup()}')).toBe(true)
    expect(importPage.includes('markBackupDone(\'safe\')')).toBe(true)
    expect(readSrc('src/components/MnemonicBackup.tsx').includes('const QUIZ_MIN = 4')).toBe(true)
  })
})

describe('mnemonic and private key placement', () => {
  it('keeps Quantum Vault mnemonic and private key controls in settings, not on Home screens', () => {
    const home = readSrc('src/pages/Home.tsx')
    const safe = readSrc('src/pages/Safe.tsx')
    const homeStart = safe.lastIndexOf('return (\n    <div className="qw">')
    expect(homeStart).toBeGreaterThan(0)
    const vaultHome = safe.slice(homeStart)
    const vaultSettings = safe.slice(safe.indexOf("if (panel === 'settings')"), homeStart)

    for (const src of [home, vaultHome]) {
      expect(src.includes('useExistingMnemonic')).toBe(false)
      expect(src.includes('exportPrivateKey')).toBe(false)
      expect(src.includes('exportVaultPrivateKey')).toBe(false)
      expect(src.includes('vaultBackup')).toBe(false)
      expect(src.includes('backupMnemonic')).toBe(false)
      expect(src.includes('MnemonicBackup')).toBe(false)
      expect(src.includes('private-key')).toBe(false)
    }

    expect(vaultSettings.includes("t('vaultBackup')")).toBe(true)
    expect(vaultSettings.includes("t('useExistingMnemonic')")).toBe(true)
    expect(vaultSettings.includes("t('exportVaultPrivateKey')")).toBe(true)
    expect(readSrc('src/pages/Settings.tsx').includes("t('exportPrivateKey')")).toBe(true)
    expect(readSrc('src/pages/Settings.tsx').includes("t('backupMnemonic')")).toBe(true)
  })
})
