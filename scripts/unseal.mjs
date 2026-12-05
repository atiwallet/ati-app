import { secp256k1 } from '@noble/curves/secp256k1.js'
import { hexToBytes } from '@noble/curves/utils.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 } from '@noble/hashes/sha2.js'

const buf = Uint8Array.from(atob(process.argv[2]), c => c.charCodeAt(0))
const E = buf.slice(0, 33)
const iv = buf.slice(33, 45)
const ct = buf.slice(45)
const S = secp256k1.getSharedSecret(hexToBytes(process.env.PK.replace(/^0x/, '')), E, false).slice(1, 33)
const k = hkdf(sha256, S, E, undefined, 32)
const key = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['decrypt'])
const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct)
console.log(new TextDecoder().decode(pt))
