import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js'
import { detectMnemonicLang, normalizeMnemonic } from './mnemonic'

export const SHAMIR_VERSION = 1
export const SHAMIR_THRESHOLD = 2
export const SHAMIR_SHARES = 3
export const SHAMIR_PREFIX = 'ATI-SSS-v1'

const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)

function gfMulSlow(a: number, b: number) {
  let left = a
  let right = b
  let product = 0
  for (let i = 0; i < 8; i += 1) {
    if (right & 1) product ^= left
    const hi = left & 0x80
    left = (left << 1) & 0xff
    if (hi) left ^= 0x1b
    right >>= 1
  }
  return product
}

function initTables() {
  let x = 1
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x
    LOG[x] = i
    x = gfMulSlow(x, 0x03)
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255]
}

initTables()

export function gfMul(a: number, b: number) {
  if (a === 0 || b === 0) return 0
  return EXP[LOG[a] + LOG[b]]
}

export function gfDiv(a: number, b: number) {
  if (b === 0) throw new Error('division by zero')
  if (a === 0) return 0
  return EXP[(LOG[a] + 255 - LOG[b]) % 255]
}

function randomByte() {
  const buf = new Uint8Array(1)
  crypto.getRandomValues(buf)
  return buf[0]
}

function checksumFor(index: number, payloadHex: string) {
  const digest = sha256(new TextEncoder().encode(`${SHAMIR_PREFIX}:${index}:${payloadHex}`))
  return bytesToHex(digest.slice(0, 8))
}

export function encodeShare(index: number, payload: Uint8Array) {
  if (!Number.isInteger(index) || index < 1 || index > 255) {
    throw new Error('invalid share index')
  }
  const payloadHex = bytesToHex(payload)
  return `${SHAMIR_PREFIX}:${index}:${payloadHex}:${checksumFor(index, payloadHex)}`
}

export type ParsedShare = {
  version: number
  index: number
  payload: Uint8Array
  raw: string
}

export class ShamirError extends Error {
  code: 'format' | 'checksum' | 'threshold' | 'duplicate' | 'mismatch'

  constructor(code: ShamirError['code'], message: string) {
    super(message)
    this.name = 'ShamirError'
    this.code = code
  }
}

export function parseShare(raw: string): ParsedShare {
  const text = raw.trim()
  const parts = text.split(':')
  if (parts.length !== 4 || parts[0] !== SHAMIR_PREFIX) {
    throw new ShamirError('format', 'Share format is invalid')
  }
  const index = Number(parts[1])
  const payloadHex = parts[2] ?? ''
  const checksum = (parts[3] ?? '').toLowerCase()
  if (!Number.isInteger(index) || index < 1 || index > 255) {
    throw new ShamirError('format', 'Share index is invalid')
  }
  if (!/^[0-9a-f]+$/i.test(payloadHex) || payloadHex.length % 2 !== 0 || payloadHex.length === 0) {
    throw new ShamirError('format', 'Share payload is invalid')
  }
  if (checksum !== checksumFor(index, payloadHex.toLowerCase())) {
    throw new ShamirError('checksum', 'Share checksum failed')
  }
  return {
    version: SHAMIR_VERSION,
    index,
    payload: hexToBytes(payloadHex.toLowerCase()),
    raw: text,
  }
}

function interpolateAtZero(points: { x: number; y: number }[]) {
  let secret = 0
  for (let i = 0; i < points.length; i += 1) {
    let basis = 1
    for (let j = 0; j < points.length; j += 1) {
      if (i === j) continue
      const numerator = points[j].x
      const denominator = points[i].x ^ points[j].x
      basis = gfMul(basis, gfDiv(numerator, denominator))
    }
    secret ^= gfMul(points[i].y, basis)
  }
  return secret
}

export function splitSecret(secret: Uint8Array, threshold = SHAMIR_THRESHOLD, shareCount = SHAMIR_SHARES) {
  if (threshold < 2) throw new Error('threshold must be at least 2')
  if (shareCount < threshold) throw new Error('share count must be at least the threshold')
  if (secret.length === 0) throw new Error('secret is empty')
  const shares = Array.from({ length: shareCount }, (_, offset) => ({
    index: offset + 1,
    payload: new Uint8Array(secret.length),
  }))
  for (let byteIndex = 0; byteIndex < secret.length; byteIndex += 1) {
    const coefficients = new Uint8Array(threshold)
    coefficients[0] = secret[byteIndex]
    for (let degree = 1; degree < threshold; degree += 1) {
      coefficients[degree] = randomByte()
    }
    for (const share of shares) {
      let y = 0
      let xPow = 1
      for (let degree = 0; degree < threshold; degree += 1) {
        y ^= gfMul(coefficients[degree], xPow)
        xPow = gfMul(xPow, share.index)
      }
      share.payload[byteIndex] = y
    }
  }
  return shares.map(share => encodeShare(share.index, share.payload))
}

export function combineShares(rawShares: readonly string[]) {
  if (rawShares.length < SHAMIR_THRESHOLD) {
    throw new ShamirError('threshold', 'At least two shares are required')
  }
  const parsed = rawShares.map(parseShare)
  const seen = new Set<number>()
  for (const share of parsed) {
    if (seen.has(share.index)) {
      throw new ShamirError('duplicate', 'Duplicate share index')
    }
    seen.add(share.index)
  }
  const length = parsed[0].payload.length
  if (parsed.some(share => share.payload.length !== length)) {
    throw new ShamirError('mismatch', 'Share lengths do not match')
  }
  const secret = new Uint8Array(length)
  for (let byteIndex = 0; byteIndex < length; byteIndex += 1) {
    secret[byteIndex] = interpolateAtZero(parsed.map(share => ({
      x: share.index,
      y: share.payload[byteIndex],
    })))
  }
  return secret
}

export function splitMnemonic(mnemonic: string) {
  const normalized = normalizeMnemonic(mnemonic)
  if (!detectMnemonicLang(normalized)) {
    throw new Error('invalid mnemonic')
  }
  return splitSecret(new TextEncoder().encode(normalized))
}

export function combineMnemonic(rawShares: readonly string[]) {
  const secret = combineShares(rawShares)
  const phrase = normalizeMnemonic(new TextDecoder().decode(secret))
  if (!detectMnemonicLang(phrase)) {
    throw new ShamirError('mismatch', 'Reconstructed mnemonic is invalid')
  }
  return phrase
}

export function tamperShare(share: string) {
  const parsed = parseShare(share)
  const payload = parsed.payload.slice()
  payload[0] = payload[0] ^ 0xff
  const payloadHex = bytesToHex(payload)
  return `${SHAMIR_PREFIX}:${parsed.index}:${payloadHex}:${checksumFor(parsed.index, payloadHex)}`
}
