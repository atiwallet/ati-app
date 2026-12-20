import { entropyToMnemonic, generateMnemonic, mnemonicToEntropy, validateMnemonic } from '@scure/bip39'
import { wordlist as english } from '@scure/bip39/wordlists/english.js'
import { wordlist as french } from '@scure/bip39/wordlists/french.js'
import { wordlist as japanese } from '@scure/bip39/wordlists/japanese.js'
import { wordlist as korean } from '@scure/bip39/wordlists/korean.js'
import { wordlist as portuguese } from '@scure/bip39/wordlists/portuguese.js'
import { wordlist as simplifiedChinese } from '@scure/bip39/wordlists/simplified-chinese.js'
import { wordlist as spanish } from '@scure/bip39/wordlists/spanish.js'

export type MnemonicLang = 'zh' | 'en' | 'fr' | 'ja' | 'ko' | 'pt' | 'es'

export const MNEMONIC_LANGS: { id: MnemonicLang; english: string; native: string }[] = [
  { id: 'zh', english: 'Chinese', native: '中文' },
  { id: 'en', english: 'English', native: 'English' },
  { id: 'fr', english: 'French', native: 'Français' },
  { id: 'ja', english: 'Japanese', native: '日本語' },
  { id: 'ko', english: 'Korean', native: '한국어' },
  { id: 'pt', english: 'Portuguese', native: 'Português' },
  { id: 'es', english: 'Spanish', native: 'Español' },
]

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

export function generateMnemonicPhrase(lang: MnemonicLang = 'en') {
  return generateMnemonic(wordlistFor(lang), 128)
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
  for (const item of MNEMONIC_LANGS) {
    if (validateMnemonic(normalized, wordlistFor(item.id))) return item.id
  }
  return null
}

export function convertMnemonic(phrase: string, from: MnemonicLang, to: MnemonicLang) {
  if (from === to) return normalizeMnemonic(phrase)
  const entropy = mnemonicToEntropy(normalizeMnemonic(phrase), wordlistFor(from))
  return entropyToMnemonic(entropy, wordlistFor(to))
}

export function normalizePrivateKey(input: string): `0x${string}` | null {
  const hex = input.trim().replace(/^0x/i, '')
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) return null
  return `0x${hex.toLowerCase()}`
}
