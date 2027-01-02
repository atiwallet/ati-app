import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ed25519 } from '@noble/curves/ed25519.js'
import worker from '../api/worker.js'
import {
  feeConfigDayIndex,
  feeConfigExpiresAt,
  handleFeeConfig,
} from '../api/feeConfig.js'
import { verifyFeeConfigPayload } from '../src/lib/feeConfig.ts'

const CHAIN_ID = 84532
const NOW = Date.parse('2027-01-02T12:00:00.000Z')
const DAY_INDEX = 14
const ADDRESSES = Array.from({ length: 365 }, (_, index) => {
  const hex = (index + 1).toString(16).padStart(40, '0')
  return `0x${hex}`
})

const secretKey = ed25519.utils.randomSecretKey()
const publicKey = ed25519.getPublicKey(secretKey)
const secretHex = Buffer.from(secretKey).toString('hex')

const META = {
  epochStartUtc: '2026-12-19T00:00:00Z',
  maxDayIndex: 364,
  defaultChainId: 84532,
  allowedChainIds: [84532, 8453],
  source: 'test',
}

function memoryKv(entries: Record<string, unknown>) {
  return {
    async get(key: string, type?: string) {
      if (!(key in entries)) return null
      const value = entries[key]
      if (type === 'json') return value
      return typeof value === 'string' ? value : JSON.stringify(value)
    },
  }
}

function env(overrides: Record<string, unknown> = {}) {
  return {
    FEE_CONFIG_KV: memoryKv({
      'fee:meta:v1': META,
      'fee:addresses:v1': ADDRESSES,
    }),
    FEE_SIGNING_PRIVATE_KEY: secretHex,
    ...overrides,
  }
}

function request(chainId: string | null = String(CHAIN_ID)) {
  const query = chainId == null ? '' : `?chainId=${encodeURIComponent(chainId)}`
  return new Request(`https://api.atiwallet.app/api/fee-config${query}`)
}

describe('fee-config route', () => {
  it('returns the signed daily payload for chain 84532', async () => {
    assert.equal(feeConfigDayIndex(NOW), DAY_INDEX)
    const response = await handleFeeConfig(request(), env(), NOW)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*')
    const body = await response.json()
    assert.deepEqual(Object.keys(body), ['dayIndex', 'chainId', 'feeAddress', 'expiresAt', 'sig'])
    assert.equal(body.dayIndex, DAY_INDEX)
    assert.equal(body.chainId, CHAIN_ID)
    assert.equal(body.feeAddress, ADDRESSES[DAY_INDEX])
    assert.equal(body.expiresAt, '2027-01-03T00:00:00.000Z')
    assert.equal(body.expiresAt, feeConfigExpiresAt(DAY_INDEX))

    const verified = verifyFeeConfigPayload(body, CHAIN_ID, NOW, publicKey)
    assert.equal(verified.feeAddress, ADDRESSES[DAY_INDEX])

    const message = new TextEncoder().encode(`${body.dayIndex}:${body.chainId}:${body.feeAddress}`)
    const signature = Buffer.from(body.sig, 'base64')
    assert.equal(signature.length, 64)
    assert.equal(ed25519.verify(signature, message, publicKey), true)
  })

  it('signs only the first three fields', async () => {
    const response = await handleFeeConfig(request(), env(), NOW)
    const body = await response.json()
    const wrong = new TextEncoder().encode(`${body.dayIndex}:${body.chainId}:${body.feeAddress}:${body.expiresAt}`)
    assert.equal(ed25519.verify(Buffer.from(body.sig, 'base64'), wrong, publicKey), false)
  })

  it('fails closed when the signing key or KV binding is missing', async () => {
    const missingKey = await handleFeeConfig(request(), env({ FEE_SIGNING_PRIVATE_KEY: '' }), NOW)
    assert.equal(missingKey.status, 503)
    const missingKv = await handleFeeConfig(request(), env({ FEE_CONFIG_KV: undefined }), NOW)
    assert.equal(missingKv.status, 503)
  })

  it('rejects an unsupported chain and an expired day', async () => {
    const badChain = await handleFeeConfig(request('1'), env(), NOW)
    assert.equal(badChain.status, 400)
    const missingChain = await handleFeeConfig(request(null), env(), NOW)
    assert.equal(missingChain.status, 400)
    const expired = await handleFeeConfig(request(), env(), Date.parse('2028-01-01T00:00:00.000Z'))
    assert.equal(expired.status, 410)
  })

  it('is mounted on the worker', async () => {
    const response = await worker.fetch(request(), env())
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.equal(body.chainId, CHAIN_ID)
    assert.equal(typeof body.sig, 'string')
  })
})
