import { ed25519 } from '@noble/curves/ed25519.js'
import { hexToBytes } from '@noble/curves/utils.js'

export const FEE_CONFIG_URL = 'https://api.atiwallet.app/api/fee-config'
export const FEE_CONFIG_PUBLIC_KEY_HEX =
  'dc0487b9b971676b62fbff6bd82007be237440960c105ef0c0f36ea56c4ba707'
export const FEE_CONFIG_EPOCH_START_UTC = Date.UTC(2026, 11, 19)
export const FEE_CONFIG_CACHE_TTL_MS = 24 * 60 * 60 * 1000
export const FEE_CONFIG_FETCH_TIMEOUT_MS = 10_000
export const FEE_CONFIG_CACHE_PREFIX = 'fee-config:v1:'

export const FEE_CONFIG_VERIFY_FAILED =
  'Fee configuration verification failed. Sending is blocked.'
export const FEE_CONFIG_UNAVAILABLE =
  'Fee configuration is unavailable. Sending is blocked. Try again later.'
export const FEE_CONFIG_EXPIRED =
  'Fee configuration has expired. Sending is blocked.'

const REQUIRED_KEYS = ['dayIndex', 'chainId', 'feeAddress', 'expiresAt', 'sig'] as const
const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/
const EMBEDDED_PUBLIC_KEY = hexToBytes(FEE_CONFIG_PUBLIC_KEY_HEX)
const DAY_MS = 86_400_000

export type FeeConfig = {
  dayIndex: number
  chainId: number
  feeAddress: string
  expiresAt: string
  sig: string
}

export type FeeConfigErrorCode = 'verify_failed' | 'unavailable' | 'expired'

export class FeeConfigError extends Error {
  code: FeeConfigErrorCode

  constructor(code: FeeConfigErrorCode, message: string) {
    super(message)
    this.name = 'FeeConfigError'
    this.code = code
  }
}

export type FeeConfigStorage = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem?(key: string): void
}

export type FeeConfigRuntime = {
  fetch?: typeof fetch
  now?: () => number
  storage?: FeeConfigStorage
  publicKey?: Uint8Array
  timeoutMs?: number
}

type CacheRecord = {
  cachedAt: number
  payload: FeeConfig
}

class FeeConfigOutageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FeeConfigOutageError'
  }
}

function resolveRuntime(runtime: FeeConfigRuntime = {}) {
  return {
    fetch: runtime.fetch ?? globalThis.fetch.bind(globalThis),
    now: runtime.now ?? (() => Date.now()),
    storage: runtime.storage ?? localStorage,
    publicKey: runtime.publicKey ?? EMBEDDED_PUBLIC_KEY,
    timeoutMs: runtime.timeoutMs ?? FEE_CONFIG_FETCH_TIMEOUT_MS,
  }
}

export function expectedExpiresAt(dayIndex: number): string {
  return new Date(FEE_CONFIG_EPOCH_START_UTC + (dayIndex + 1) * DAY_MS).toISOString()
}

export function currentFeeConfigDayIndex(now: number): number {
  return Math.floor((now - FEE_CONFIG_EPOCH_START_UTC) / DAY_MS)
}

export function feeConfigCacheKey(chainId: number): string {
  return `${FEE_CONFIG_CACHE_PREFIX}${chainId}`
}

export function feeConfigUserMessage(error: unknown): string {
  if (error instanceof FeeConfigError) return error.message
  if (error instanceof Error && error.message) return error.message
  return FEE_CONFIG_VERIFY_FAILED
}

function failVerify(): never {
  throw new FeeConfigError('verify_failed', FEE_CONFIG_VERIFY_FAILED)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value)
}

function decodeBase64(value: string): Uint8Array | null {
  if (value.length === 0 || value.length % 4 !== 0 || !BASE64_RE.test(value)) return null
  try {
    const binary = atob(value)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

function canonicalMessage(dayIndex: number, chainId: number, feeAddress: string): Uint8Array {
  return new TextEncoder().encode(`${dayIndex}:${chainId}:${feeAddress}`)
}

function utcDayStamp(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

export function verifyFeeConfigPayload(
  payload: unknown,
  expectedChainId: number,
  now: number,
  publicKey: Uint8Array = EMBEDDED_PUBLIC_KEY,
): FeeConfig {
  if (!isPlainObject(payload)) failVerify()

  const keys = Object.keys(payload)
  if (keys.length !== REQUIRED_KEYS.length) failVerify()
  for (const key of REQUIRED_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(payload, key)) failVerify()
  }

  const { dayIndex, chainId, feeAddress, expiresAt, sig } = payload

  if (typeof dayIndex !== 'number' || !Number.isInteger(dayIndex) || dayIndex < 0) failVerify()
  if (typeof chainId !== 'number' || !Number.isInteger(chainId)) failVerify()
  if (chainId !== expectedChainId) failVerify()
  if (typeof feeAddress !== 'string' || !ADDRESS_RE.test(feeAddress)) failVerify()
  if (typeof expiresAt !== 'string') failVerify()
  if (expiresAt !== expectedExpiresAt(dayIndex)) failVerify()
  const expiresAtMs = Date.parse(expiresAt)
  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= now) failVerify()
  if (typeof sig !== 'string') failVerify()

  const signature = decodeBase64(sig)
  if (!signature || signature.length !== 64) failVerify()

  let valid = false
  try {
    valid = ed25519.verify(signature, canonicalMessage(dayIndex, chainId, feeAddress), publicKey)
  } catch {
    valid = false
  }
  if (!valid) failVerify()

  return { dayIndex, chainId, feeAddress, expiresAt, sig }
}

function readCacheRecord(chainId: number, storage: FeeConfigStorage): CacheRecord | null {
  const raw = storage.getItem(feeConfigCacheKey(chainId))
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!isPlainObject(parsed)) return null
    if (typeof parsed.cachedAt !== 'number' || !Number.isFinite(parsed.cachedAt)) return null
    if (!isPlainObject(parsed.payload)) return null
    return { cachedAt: parsed.cachedAt, payload: parsed.payload as FeeConfig }
  } catch {
    return null
  }
}

function writeCacheRecord(
  chainId: number,
  payload: FeeConfig,
  cachedAt: number,
  storage: FeeConfigStorage,
) {
  const record: CacheRecord = { cachedAt, payload }
  storage.setItem(feeConfigCacheKey(chainId), JSON.stringify(record))
}

function readVerifiedCache(
  chainId: number,
  now: number,
  storage: FeeConfigStorage,
  publicKey: Uint8Array,
): FeeConfig | null {
  const record = readCacheRecord(chainId, storage)
  if (!record) return null
  if (record.cachedAt > now) return null
  if (now - record.cachedAt > FEE_CONFIG_CACHE_TTL_MS) return null
  if (utcDayStamp(record.cachedAt) !== utcDayStamp(now)) return null

  try {
    const verified = verifyFeeConfigPayload(record.payload, chainId, now, publicKey)
    if (verified.dayIndex !== currentFeeConfigDayIndex(now)) return null
    if (Date.parse(verified.expiresAt) <= now) return null
    return verified
  } catch {
    return null
  }
}

async function fetchFeeConfigResponse(
  chainId: number,
  runtime: ReturnType<typeof resolveRuntime>,
): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), runtime.timeoutMs)
  try {
    const url = `${FEE_CONFIG_URL}?chainId=${encodeURIComponent(String(chainId))}`
    const response = await runtime.fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    })

    if (response.status === 410) {
      throw new FeeConfigError('expired', FEE_CONFIG_EXPIRED)
    }
    if (response.status === 408 || response.status >= 500) {
      throw new FeeConfigOutageError(`fee-config http ${response.status}`)
    }
    if (!response.ok) {
      throw new FeeConfigError('unavailable', FEE_CONFIG_UNAVAILABLE)
    }

    try {
      return await response.json()
    } catch {
      failVerify()
    }
  } catch (error) {
    if (error instanceof FeeConfigError) throw error
    throw new FeeConfigOutageError(error instanceof Error ? error.message : 'fee-config fetch failed')
  } finally {
    clearTimeout(timer)
  }
}

export async function loadVerifiedFeeConfig(
  chainId: number,
  runtime: FeeConfigRuntime = {},
): Promise<FeeConfig> {
  const rt = resolveRuntime(runtime)
  const now = rt.now()

  try {
    const payload = await fetchFeeConfigResponse(chainId, rt)
    const verified = verifyFeeConfigPayload(payload, chainId, now, rt.publicKey)
    writeCacheRecord(chainId, verified, now, rt.storage)
    return verified
  } catch (error) {
    if (error instanceof FeeConfigError) throw error
    const cached = readVerifiedCache(chainId, rt.now(), rt.storage, rt.publicKey)
    if (cached) return cached
    throw new FeeConfigError('unavailable', FEE_CONFIG_UNAVAILABLE)
  }
}

export async function assertFeeConfigBeforeSend(
  chainId: number,
  runtime: FeeConfigRuntime = {},
): Promise<FeeConfig> {
  return loadVerifiedFeeConfig(chainId, runtime)
}

export async function guardSend<T>(
  chainId: number,
  send: () => T | Promise<T>,
  runtime: FeeConfigRuntime = {},
): Promise<T> {
  await assertFeeConfigBeforeSend(chainId, runtime)
  return await send()
}
