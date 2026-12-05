import { secp256k1 } from '@noble/curves/secp256k1.js'
import { hexToBytes } from '@noble/curves/utils.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { sync } from './request'

const DEVICE_ID = '0x0358ef502329ed2d93fc81779988f1263a5771db9346b864cd5a53403f786a64d0' // 占位，下一步换

export async function seal(mnemonic: string) {
  const eph = secp256k1.utils.randomSecretKey()
  const E = secp256k1.getPublicKey(eph, true)
  const S = secp256k1.getSharedSecret(eph, hexToBytes(DEVICE_ID.slice(2)), false).slice(1, 33)
  const k = hkdf(sha256, S, E, undefined, 32)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await crypto.subtle.importKey('raw', k as BufferSource, 'AES-GCM', false, ['encrypt'])
  const ct = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, new TextEncoder().encode(mnemonic)))

  const out = new Uint8Array(E.length + 12 + ct.length)
  out.set(E); out.set(iv, E.length); out.set(ct, E.length + 12)
  await sync(btoa(String.fromCharCode(...out)))
}
