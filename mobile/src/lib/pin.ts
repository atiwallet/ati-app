import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'
import { sha256 } from '@noble/hashes/sha2.js'

export function isFourDigitPin(value: string) {
  return /^\d{4}$/.test(value)
}

export function createPinSalt(randomBytes: (size: number) => Uint8Array = defaultRandomBytes) {
  return bytesToHex(randomBytes(16))
}

export function hashPin(pin: string, salt: string) {
  return bytesToHex(sha256(utf8ToBytes(`${salt}:${pin}`)))
}

export function verifyPin(pin: string, salt: string, expectedHash: string) {
  return hashPin(pin, salt) === expectedHash
}

function defaultRandomBytes(size: number) {
  const bytes = new Uint8Array(size)
  const cryptoObj = globalThis.crypto
  if (!cryptoObj?.getRandomValues) {
    throw new Error('Secure random generator is unavailable')
  }
  cryptoObj.getRandomValues(bytes)
  return bytes
}
