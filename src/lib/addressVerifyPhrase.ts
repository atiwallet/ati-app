import { wordlist as english } from '@scure/bip39/wordlists/english.js'
import { getAddress, isAddress, keccak256, stringToBytes, toBytes } from 'viem'

const WORD_SET = new Set(english)

function hashFirstFourBytes(address: string): [number, number, number, number] | null {
  const trimmed = address.trim()
  if (!trimmed) return null
  let digestInput: Uint8Array
  if (isAddress(trimmed)) {
    try {
      digestInput = toBytes(getAddress(trimmed))
    } catch {
      return null
    }
  } else {
    digestInput = stringToBytes(trimmed)
  }
  const hash = keccak256(digestInput)
  const body = hash.slice(2)
  return [
    parseInt(body.slice(0, 2), 16),
    parseInt(body.slice(2, 4), 16),
    parseInt(body.slice(4, 6), 16),
    parseInt(body.slice(6, 8), 16),
  ]
}

/** keccak256(address) → first 4 bytes → each % 2048 → BIP39 English words. */
export function addressVerificationWords(address: string): string[] | null {
  const bytes = hashFirstFourBytes(address)
  if (!bytes) return null
  return bytes.map(b => english[b % 2048]!)
}

export function addressVerificationPhrase(address: string): string | null {
  const words = addressVerificationWords(address)
  return words ? words.join(' ') : null
}

export function parseCounterpartyVerifyPhrase(input: string): string[] | null {
  const parts = input.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (parts.length !== 4) return null
  if (!parts.every(w => WORD_SET.has(w))) return null
  return parts
}

export function verifyPhrasesMatch(expectedInput: string, address: string): boolean | null {
  const typed = parseCounterpartyVerifyPhrase(expectedInput)
  const computed = addressVerificationWords(address)
  if (!typed || !computed) return null
  return typed.every((w, i) => w === computed[i]!.toLowerCase())
}