const CORS_HEADERS = {
  'content-type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'cache-control': 'no-store',
}

export const FEE_CONFIG_EPOCH_START_UTC = Date.UTC(2026, 11, 19)
const DAY_MS = 86_400_000
const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/
const PKCS8_ED25519_PREFIX = Uint8Array.from([
  0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
])

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS })
}

function unavailable() {
  return json({ error: 'unavailable' }, 503)
}

export function feeConfigDayIndex(now) {
  return Math.floor((now - FEE_CONFIG_EPOCH_START_UTC) / DAY_MS)
}

export function feeConfigExpiresAt(dayIndex) {
  return new Date(FEE_CONFIG_EPOCH_START_UTC + (dayIndex + 1) * DAY_MS).toISOString()
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

function base64ToBytes(value) {
  try {
    const binary = atob(value)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

function bytesToBase64(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function pkcs8FromSeed(seed) {
  const pkcs8 = new Uint8Array(PKCS8_ED25519_PREFIX.length + seed.length)
  pkcs8.set(PKCS8_ED25519_PREFIX, 0)
  pkcs8.set(seed, PKCS8_ED25519_PREFIX.length)
  return pkcs8
}

export function decodeSigningKey(raw) {
  if (typeof raw !== 'string') return null
  const text = raw.trim()
  if (!text) return null

  const pem = text.match(/-----BEGIN ([A-Z0-9 ]+)-----([\s\S]+?)-----END \1-----/)
  if (pem) {
    const der = base64ToBytes(pem[2].replace(/\s+/g, ''))
    if (!der) return null
    if (der.length === 32) return pkcs8FromSeed(der)
    return der
  }

  if (/^(0x)?[0-9a-fA-F]{64}$/.test(text)) {
    return pkcs8FromSeed(hexToBytes(text.startsWith('0x') ? text.slice(2) : text))
  }

  const decoded = base64ToBytes(text)
  if (!decoded) return null
  if (decoded.length === 32) return pkcs8FromSeed(decoded)
  if (decoded.length > 32) return decoded
  return null
}

async function signEd25519(pkcs8, message) {
  const key = await crypto.subtle.importKey('pkcs8', pkcs8, { name: 'Ed25519' }, false, ['sign'])
  const signature = await crypto.subtle.sign({ name: 'Ed25519' }, key, message)
  return bytesToBase64(new Uint8Array(signature))
}

async function readJson(kv, key) {
  const value = await kv.get(key, 'json')
  if (value == null) return null
  if (typeof value === 'string') return JSON.parse(value)
  return value
}

function allowedChainIds(meta) {
  if (!meta || !Array.isArray(meta.allowedChainIds)) return null
  const ids = meta.allowedChainIds.filter((id) => Number.isInteger(id))
  return ids.length > 0 ? ids : null
}

export async function handleFeeConfig(request, env, now = Date.now()) {
  if (!env?.FEE_CONFIG_KV || typeof env.FEE_SIGNING_PRIVATE_KEY !== 'string' || !env.FEE_SIGNING_PRIVATE_KEY.trim()) {
    return unavailable()
  }

  const pkcs8 = decodeSigningKey(env.FEE_SIGNING_PRIVATE_KEY)
  if (!pkcs8) return unavailable()

  const chainRaw = new URL(request.url).searchParams.get('chainId')
  if (chainRaw == null || chainRaw.trim() === '' || !/^-?\d+$/.test(chainRaw.trim())) {
    return json({ error: 'invalid chainId' }, 400)
  }
  const chainId = Number(chainRaw)
  if (!Number.isInteger(chainId)) return json({ error: 'invalid chainId' }, 400)

  let meta
  let addresses
  try {
    meta = await readJson(env.FEE_CONFIG_KV, 'fee:meta:v1')
    addresses = await readJson(env.FEE_CONFIG_KV, 'fee:addresses:v1')
  } catch {
    return unavailable()
  }

  const chains = allowedChainIds(meta)
  if (!chains || !Array.isArray(addresses)) return unavailable()
  if (!chains.includes(chainId)) return json({ error: 'unsupported chainId' }, 400)

  const epochMs = Date.parse(meta.epochStartUtc)
  if (!Number.isFinite(epochMs) || epochMs !== FEE_CONFIG_EPOCH_START_UTC) return unavailable()

  const dayIndex = feeConfigDayIndex(now)
  const maxDayIndex = Number.isInteger(meta.maxDayIndex) ? meta.maxDayIndex : addresses.length - 1
  if (dayIndex < 0 || dayIndex > maxDayIndex || dayIndex >= addresses.length) {
    return json({ error: 'expired' }, 410)
  }

  const feeAddress = addresses[dayIndex]
  if (typeof feeAddress !== 'string' || !ADDRESS_RE.test(feeAddress)) return unavailable()

  const expiresAt = feeConfigExpiresAt(dayIndex)
  if (Date.parse(expiresAt) <= now) return json({ error: 'expired' }, 410)

  try {
    const message = new TextEncoder().encode(`${dayIndex}:${chainId}:${feeAddress}`)
    const sig = await signEd25519(pkcs8, message)
    return json({ dayIndex, chainId, feeAddress, expiresAt, sig })
  } catch {
    return unavailable()
  }
}
