import { generateMnemonic, validateMnemonic } from '@scure/bip39'
import { wordlist as english } from '@scure/bip39/wordlists/english.js'
import { wordlist as french } from '@scure/bip39/wordlists/french.js'
import { wordlist as japanese } from '@scure/bip39/wordlists/japanese.js'
import { wordlist as korean } from '@scure/bip39/wordlists/korean.js'
import { wordlist as portuguese } from '@scure/bip39/wordlists/portuguese.js'
import { wordlist as simplifiedChinese } from '@scure/bip39/wordlists/simplified-chinese.js'
import { wordlist as spanish } from '@scure/bip39/wordlists/spanish.js'

export type MnemonicLang = 'zh' | 'en' | 'fr' | 'ja' | 'ko' | 'pt' | 'es'

const WORDLISTS: Record<MnemonicLang, string[]> = {
  zh: simplifiedChinese,
  en: english,
  fr: french,
  ja: japanese,
  ko: korean,
  pt: portuguese,
  es: spanish,
}

export function wordlistFor(lang: MnemonicLang) {
  return WORDLISTS[lang]
}

export function generateMnemonicPhrase() {
  return generateMnemonic(english, 128)
}

export function splitMnemonic(phrase: string) {
  return phrase.trim().split(/[\s\u3000]+/).filter(Boolean)
}

export function normalizeMnemonic(phrase: string) {
  return splitMnemonic(phrase).join(' ')
}

export function isValidMnemonic(phrase: string, lang: MnemonicLang) {
  return validateMnemonic(normalizeMnemonic(phrase), wordlistFor(lang))
}

export function detectMnemonicLang(phrase: string): MnemonicLang | null {
  const normalized = normalizeMnemonic(phrase)
  for (const lang of Object.keys(WORDLISTS) as MnemonicLang[]) {
    if (validateMnemonic(normalized, wordlistFor(lang))) return lang
  }
  return null
}

export function normalizePrivateKey(input: string): `0x${string}` | null {
  const hex = input.trim().replace(/^0x/i, '')
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) return null
  return `0x${hex.toLowerCase()}`
}
