import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ed25519 } from '@noble/curves/ed25519.js'
import {
  FEE_CONFIG_CACHE_TTL_MS,
  FEE_CONFIG_EXPIRED,
  FEE_CONFIG_UNAVAILABLE,
  FEE_CONFIG_VERIFY_FAILED,
  assertFeeConfigBeforeSend,
  expectedExpiresAt,
  feeConfigCacheKey,
  guardSend,
  loadVerifiedFeeConfig,
  verifyFeeConfigPayload,
  type FeeConfig,
  type FeeConfigStorage,
} from '../src/lib/feeConfig.ts'

const CHAIN_ID = 84532
const FEE_ADDRESS = '0xdAC2415af3f28E0BDf2968E5bA76539EF5F8f2a3'
const NOW = Date.parse('2026-12-20T12:00:00.000Z')
const DAY_INDEX = 1

const secretKey = ed25519.utils.randomSecretKey()
const publicKey = ed25519.getPublicKey(secretKey)

function memoryStorage(initial: Record<string, string> = {}): FeeConfigStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem(key) {
      return data.get(key) ?? null
    },
    setItem(key, value) {
      data.set(key, value)
    },
    removeItem(key) {
      data.delete(key)
    },
  }
}

function signPayload(fields: Omit<FeeConfig, 'sig'>): FeeConfig {
  const message = new TextEncoder().encode(`${fields.dayIndex}:${fields.chainId}:${fields.feeAddress}`)
  const signature = ed25519.sign(message, secretKey)
  return {
    ...fields,
    sig: Buffer.from(signature).toString('base64'),
  }
}

function validPayload(overrides: Partial<Omit<FeeConfig, 'sig'>> = {}): FeeConfig {
  const dayIndex = overrides.dayIndex ?? DAY_INDEX
  return signPayload({
    dayIndex,
    chainId: overrides.chainId ?? CHAIN_ID,
    feeAddress: overrides.feeAddress ?? FEE_ADDRESS,
    expiresAt: overrides.expiresAt ?? expectedExpiresAt(dayIndex),
  })
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function runtime(options: {
  fetchImpl: typeof fetch
  storage?: FeeConfigStorage
  now?: number
}) {
  return {
    fetch: options.fetchImpl,
    storage: options.storage ?? memoryStorage(),
    now: () => options.now ?? NOW,
    publicKey,
    timeoutMs: 50,
  }
}

describe('fee-config verification', () => {
  it('accepts a valid signed response and caches it', async () => {
    const payload = validPayload()
    const storage = memoryStorage()
    const config = await loadVerifiedFeeConfig(CHAIN_ID, runtime({
      storage,
      fetchImpl: async () => jsonResponse(payload),
    }))

    assert.deepEqual(config, payload)
    const cached = JSON.parse(storage.getItem(feeConfigCacheKey(CHAIN_ID)) ?? 'null') as {
      cachedAt: number
      payload: FeeConfig
    }
    assert.equal(cached.cachedAt, NOW)
    assert.deepEqual(cached.payload, payload)
    assert.deepEqual(verifyFeeConfigPayload(payload, CHAIN_ID, NOW, publicKey), payload)
  })

  it('calls the default fetch with the global receiver', async () => {
    const payload = validPayload()
    const originalFetch = globalThis.fetch
    const storage = memoryStorage()
    globalThis.fetch = function (this: unknown) {
      if (this !== globalThis) {
        throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation")
      }
      return Promise.resolve(jsonResponse(payload))
    } as typeof fetch

    try {
      const config = await loadVerifiedFeeConfig(CHAIN_ID, {
        storage,
        now: () => NOW,
        publicKey,
      })
      assert.deepEqual(config, payload)
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('rejects tampering of each response field', () => {
    const payload = validPayload()
    const cases: Array<[string, unknown]> = [
      ['dayIndex', { ...payload, dayIndex: payload.dayIndex + 1 }],
      ['chainId', { ...payload, chainId: 8453 }],
      ['feeAddress', { ...payload, feeAddress: '0x0000000000000000000000000000000000000001' }],
      ['expiresAt', { ...payload, expiresAt: '2026-12-22T00:00:00.000Z' }],
      ['sig', { ...payload, sig: Buffer.alloc(64, 7).toString('base64') }],
      ['extra field', { ...payload, extra: true }],
      ['missing field', { dayIndex: payload.dayIndex, chainId: payload.chainId, feeAddress: payload.feeAddress, expiresAt: payload.expiresAt }],
    ]

    for (const [label, tampered] of cases) {
      assert.throws(
        () => verifyFeeConfigPayload(tampered, CHAIN_ID, NOW, publicKey),
        (error: unknown) => error instanceof Error && error.message === FEE_CONFIG_VERIFY_FAILED,
        label,
      )
    }
  })

  it('rejects send and surfaces the error when verification fails', async () => {
    const payload = { ...validPayload(), feeAddress: '0x0000000000000000000000000000000000000001' }
    let sent = false

    await assert.rejects(
      () => guardSend(CHAIN_ID, () => {
        sent = true
        return 'sent'
      }, runtime({
        fetchImpl: async () => jsonResponse(payload),
      })),
      (error: unknown) => error instanceof Error && error.message === FEE_CONFIG_VERIFY_FAILED,
    )
    assert.equal(sent, false)
  })

  it('does not fall back to cache when the server returns a tampered signature', async () => {
    const storage = memoryStorage()
    const good = validPayload()
    storage.setItem(feeConfigCacheKey(CHAIN_ID), JSON.stringify({ cachedAt: NOW - 60_000, payload: good }))

    await assert.rejects(
      () => loadVerifiedFeeConfig(CHAIN_ID, runtime({
        storage,
        fetchImpl: async () => jsonResponse({ ...good, sig: Buffer.alloc(64, 9).toString('base64') }),
      })),
      (error: unknown) => error instanceof Error && error.message === FEE_CONFIG_VERIFY_FAILED,
    )
  })

  it('does not fall back to cache when the server returns 410', async () => {
    const storage = memoryStorage()
    storage.setItem(
      feeConfigCacheKey(CHAIN_ID),
      JSON.stringify({ cachedAt: NOW - 60_000, payload: validPayload() }),
    )

    await assert.rejects(
      () => assertFeeConfigBeforeSend(CHAIN_ID, runtime({
        storage,
        fetchImpl: async () => jsonResponse({ error: 'EXPIRED_DAY_INDEX' }, 410),
      })),
      (error: unknown) => error instanceof Error && error.message === FEE_CONFIG_EXPIRED,
    )
  })

  it('falls back to a same-day cache on server outage within 24h and before expiresAt', async () => {
    const storage = memoryStorage()
    const payload = validPayload()
    storage.setItem(
      feeConfigCacheKey(CHAIN_ID),
      JSON.stringify({ cachedAt: NOW - 60 * 60 * 1000, payload }),
    )

    const config = await loadVerifiedFeeConfig(CHAIN_ID, runtime({
      storage,
      fetchImpl: async () => jsonResponse({ error: 'unavailable' }, 503),
    }))
    assert.deepEqual(config, payload)
  })

  it('falls back to cache on network failure', async () => {
    const storage = memoryStorage()
    const payload = validPayload()
    storage.setItem(
      feeConfigCacheKey(CHAIN_ID),
      JSON.stringify({ cachedAt: NOW - 5_000, payload }),
    )

    const config = await loadVerifiedFeeConfig(CHAIN_ID, runtime({
      storage,
      fetchImpl: async () => {
        throw new TypeError('network down')
      },
    }))
    assert.deepEqual(config, payload)
  })

  it('rejects outage fallback once the cache is older than 24h', async () => {
    const storage = memoryStorage()
    storage.setItem(
      feeConfigCacheKey(CHAIN_ID),
      JSON.stringify({
        cachedAt: NOW - FEE_CONFIG_CACHE_TTL_MS - 1,
        payload: validPayload(),
      }),
    )

    await assert.rejects(
      () => loadVerifiedFeeConfig(CHAIN_ID, runtime({
        storage,
        fetchImpl: async () => jsonResponse({ error: 'unavailable' }, 500),
      })),
      (error: unknown) => error instanceof Error && error.message === FEE_CONFIG_UNAVAILABLE,
    )
  })

  it('rejects outage fallback at or after expiresAt', async () => {
    const storage = memoryStorage()
    const payload = validPayload()
    storage.setItem(
      feeConfigCacheKey(CHAIN_ID),
      JSON.stringify({ cachedAt: NOW, payload }),
    )
    const expiresAt = Date.parse(payload.expiresAt)

    await assert.rejects(
      () => loadVerifiedFeeConfig(CHAIN_ID, runtime({
        storage,
        now: expiresAt,
        fetchImpl: async () => {
          throw new TypeError('timeout')
        },
      })),
      (error: unknown) => error instanceof Error && error.message === FEE_CONFIG_UNAVAILABLE,
    )
  })

  it('rejects outage fallback when cache is missing or tampered', async () => {
    await assert.rejects(
      () => loadVerifiedFeeConfig(CHAIN_ID, runtime({
        fetchImpl: async () => jsonResponse({ error: 'unavailable' }, 502),
      })),
      (error: unknown) => error instanceof Error && error.message === FEE_CONFIG_UNAVAILABLE,
    )

    const storage = memoryStorage()
    const tampered = { ...validPayload(), dayIndex: 99 }
    storage.setItem(
      feeConfigCacheKey(CHAIN_ID),
      JSON.stringify({ cachedAt: NOW - 1_000, payload: tampered }),
    )

    await assert.rejects(
      () => loadVerifiedFeeConfig(CHAIN_ID, runtime({
        storage,
        fetchImpl: async () => {
          throw new TypeError('offline')
        },
      })),
      (error: unknown) => error instanceof Error && error.message === FEE_CONFIG_UNAVAILABLE,
    )
  })
})
