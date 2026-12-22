import { generateMnemonic, validateMnemonic } from '@scure/bip39'
import { wordlist as english } from '@scure/bip39/wordlists/english.js'

export function generateEnglishMnemonic() {
  return generateMnemonic(english, 128)
}

export function splitMnemonic(phrase: string) {
  return phrase.trim().split(/[\s\u3000]+/).filter(Boolean)
}

export function normalizeMnemonic(phrase: string) {
  return splitMnemonic(phrase).join(' ').toLowerCase()
}

export function isValidEnglishMnemonic(phrase: string) {
  const words = splitMnemonic(normalizeMnemonic(phrase))
  if (words.length !== 12) return false
  return validateMnemonic(words.join(' '), english)
}

export function englishWordlist() {
  return english
}
