import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { generateMnemonic } from '@scure/bip39'
import { wordlist as english } from '@scure/bip39/wordlists/english.js'
import { wordlist as japanese } from '@scure/bip39/wordlists/japanese.js'
import {
  detectMnemonicLang,
  generateMnemonicPhrase,
  isValidMnemonic,
  splitMnemonic,
} from '../src/lib/mnemonic'
import { createVault } from '../src/lib/vault'
import { LANGS } from '../src/lib/i18n/langs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function readSrc(relativePath: string) {
  return readFileSync(join(root, relativePath), 'utf8')
}

describe('English BIP39 mnemonic lock', () => {
  it('generates a 12-word English BIP39 phrase', () => {
    const phrase = generateMnemonicPhrase()
    const words = splitMnemonic(phrase)
    expect(words).toHaveLength(12)
    expect(isValidMnemonic(phrase, 'en')).toBe(true)
    for (const word of words) {
      expect(english.includes(word)).toBe(true)
    }
  })

  it('does not generate phrases from other BIP39 wordlists', () => {
    for (let i = 0; i < 8; i += 1) {
      const phrase = generateMnemonicPhrase()
      expect(detectMnemonicLang(phrase)).toBe('en')
      expect(isValidMnemonic(phrase, 'ja')).toBe(false)
      expect(isValidMnemonic(phrase, 'zh')).toBe(false)
    }
  })

  it('still detects imported non-English phrases for recovery', () => {
    const japanesePhrase = generateMnemonic(japanese, 128)
    expect(detectMnemonicLang(japanesePhrase)).toBe('ja')
    expect(isValidMnemonic(japanesePhrase, 'en')).toBe(false)
  })

  it('creates new vaults with English mnemonics only', async () => {
    const created = await createVault('pw123456', 0, 'password')
    expect(created.vault.mnemonicLang).toBe('en')
    expect(detectMnemonicLang(created.mnemonic)).toBe('en')
    expect(splitMnemonic(created.mnemonic)).toHaveLength(12)
  })
})

describe('mnemonic language picker removal', () => {
  it('removes the mnemonic wordlist picker from wallet screens', () => {
    const files = [
      'src/App.tsx',
      'src/pages/CreateWallet.tsx',
      'src/pages/VaultBackup.tsx',
      'src/components/MnemonicBackup.tsx',
    ]
    for (const file of files) {
      const src = readSrc(file)
      expect(src.includes('MnemonicLangPicker'), file).toBe(false)
      expect(src.includes('mnemonic-lang'), file).toBe(false)
      expect(src.includes('onMnemonicLang'), file).toBe(false)
    }
    expect(readSrc('src/lib/mnemonic.ts').includes('generateMnemonic(english, 128)')).toBe(true)
  })

  it('keeps copy, privacy shield, and 4-word verification on backup', () => {
    const src = readSrc('src/components/MnemonicBackup.tsx')
    expect(src.includes("t('copyMnemonic')")).toBe(true)
    expect(src.includes('mnemonic-shield')).toBe(true)
    expect(src.includes('ShieldIcon')).toBe(true)
    expect(src.includes('const QUIZ_MIN = 4')).toBe(true)
  })

  it('leaves the 19-language app interface picker in place', () => {
    expect(LANGS).toHaveLength(19)
    const picker = readSrc('src/components/LanguagePicker.tsx')
    expect(picker.includes('lang-picker')).toBe(true)
    expect(readSrc('src/components/I18nProvider.tsx').includes('I18nProvider')).toBe(true)
    expect(readSrc('src/pages/CreateWallet.tsx').includes('LanguagePicker')).toBe(true)
  })
})
