#!/usr/bin/env node
/**
 * Temporary E2E helper: decrypt snap from /v1/dev (base64 JSON with e/n/c).
 * Usage:
 *   ATI_DEV_PRIVATE_JWK='{"kty":"EC",...}' node scripts/decrypt-dev-snap.mjs <snap-b64>
 *   node scripts/decrypt-dev-snap.mjs <snap-b64> /path/to/private.jwk.json
 */
const snapB64 = process.argv[2]
const jwkPath = process.argv[3]
if (!snapB64) {
  console.error('Usage: decrypt-dev-snap.mjs <snap-base64> [private.jwk.json]')
  process.exit(1)
}

let jwk = process.env.ATI_DEV_PRIVATE_JWK
  ? JSON.parse(process.env.ATI_DEV_PRIVATE_JWK)
  : null
if (!jwk && jwkPath) {
  jwk = JSON.parse(await (await import('node:fs/promises')).readFile(jwkPath, 'utf8'))
}
if (!jwk?.d) {
  console.error('Missing P-256 private JWK (set ATI_DEV_PRIVATE_JWK or pass a .json path).')
  process.exit(1)
}

const b64dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const outer = JSON.parse(new TextDecoder().decode(b64dec(snapB64)))
const pubB64 = outer.e ?? outer.u
const { n, c } = outer
if (!pubB64 || !n || !c) throw new Error('snap missing (e|u)/n/c')

const privateKey = await crypto.subtle.importKey(
  'jwk',
  jwk,
  { name: 'ECDH', namedCurve: 'P-256' },
  false,
  ['deriveKey'],
)
const ephemeralPublic = await crypto.subtle.importKey(
  'raw',
  b64dec(pubB64),
  { name: 'ECDH', namedCurve: 'P-256' },
  false,
  [],
)
const aesKey = await crypto.subtle.deriveKey(
  { name: 'ECDH', public: ephemeralPublic },
  privateKey,
  { name: 'AES-GCM', length: 256 },
  false,
  ['decrypt'],
)
const plain = await crypto.subtle.decrypt(
  { name: 'AES-GCM', iv: b64dec(n) },
  aesKey,
  b64dec(c),
)
console.log(new TextDecoder().decode(plain))