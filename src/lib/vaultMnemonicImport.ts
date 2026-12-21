import { mnemonicToSeedSync, validateMnemonic } from '@scure/bip39'
import { wordlist as english } from '@scure/bip39/wordlists/english.js'
import { mnemonicToAccount } from 'viem/accounts'
import { markNeedsBackup } from './backup'
import { loadMainVault } from './decoy'
import { getAccount } from './lock'
import { splitMnemonic } from './mnemonic'
import { hasSafe, rewriteSafeMnemonic } from './safe'
import { deriveMnemonicAddress } from './vault'

export const VAULT_IMPORT_FORCED_BACKUP = true

export type VaultMnemonicImportError =
  | 'count'
  | 'word'
  | 'checksum'
  | 'duplicate'
  | 'missing'

export type VaultMnemonicInspection =
  | { ok: true; phrase: string; words: string[] }
  | { ok: false; code: VaultMnemonicImportError; index?: number; word?: string }

export function normalizeImportedMnemonic(phrase: string) {
  return splitMnemonic(phrase).map(word => word.toLowerCase()).join(' ')
}

export function inspectEnglishVaultMnemonic(phrase: string): VaultMnemonicInspection {
  const words = splitMnemonic(phrase).map(word => word.toLowerCase())
  if (words.length !== 12 && words.length !== 24) {
    return { ok: false, code: 'count' }
  }
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index]!
    if (!english.includes(word)) {
      return { ok: false, code: 'word', index, word }
    }
  }
  const normalized = words.join(' ')
  if (!validateMnemonic(normalized, english)) {
    return { ok: false, code: 'checksum' }
  }
  return { ok: true, phrase: normalized, words }
}

function seedsEqual(left: string, right: string) {
  const a = mnemonicToSeedSync(left)
  const b = mnemonicToSeedSync(right)
  if (a.length !== b.length) return false
  return a.every((value, index) => value === b[index])
}

function addressesForMnemonic(phrase: string) {
  return [
    deriveMnemonicAddress(phrase, '', 0),
    mnemonicToAccount(phrase, { accountIndex: 1, addressIndex: 0 }).address,
  ].map(addr => addr.toLowerCase())
}

export function mnemonicDuplicatesMainWallet(
  phrase: string,
  mainMnemonic?: string | null,
) {
  const normalized = normalizeImportedMnemonic(phrase)
  if (!normalized) return false

  if (mainMnemonic) {
    const mainNormalized = normalizeImportedMnemonic(mainMnemonic)
    if (mainNormalized && (mainNormalized === normalized || seedsEqual(mainNormalized, normalized))) {
      return true
    }
  }

  const derived = new Set(addressesForMnemonic(normalized))
  const mainVault = loadMainVault()
  if (mainVault?.addr && derived.has(mainVault.addr.toLowerCase())) return true

  const account = getAccount()
  if (account?.address && derived.has(account.address.toLowerCase())) return true

  return false
}

export function validateVaultMnemonicImport(
  phrase: string,
  mainMnemonic?: string | null,
): VaultMnemonicInspection {
  const inspected = inspectEnglishVaultMnemonic(phrase)
  if (!inspected.ok) return inspected
  if (mnemonicDuplicatesMainWallet(inspected.phrase, mainMnemonic)) {
    return { ok: false, code: 'duplicate' }
  }
  return inspected
}

export function vaultImportRequiresBackup() {
  return VAULT_IMPORT_FORCED_BACKUP
}

export async function importExistingSafeMnemonic(
  password: string,
  phrase: string,
  mainMnemonic?: string | null,
) {
  if (!hasSafe()) {
    return { ok: false as const, code: 'missing' as const }
  }
  const checked = validateVaultMnemonicImport(phrase, mainMnemonic)
  if (!checked.ok) return checked
  await rewriteSafeMnemonic(password, checked.phrase, 'en')
  markNeedsBackup('safe')
  return {
    ok: true as const,
    phrase: checked.phrase,
    words: checked.words,
    requiresBackup: vaultImportRequiresBackup(),
  }
}
