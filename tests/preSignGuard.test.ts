import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { CRITICAL_CONFIG, expectedChainId, expectedTokenAddresses } from '../src/lib/criticalConfig.ts'
import { assertPreSignConsistency, guardSign, PRE_SIGN_REJECTED, PreSignError } from '../src/lib/preSignGuard.ts'

function mainnetRuntime() {
  const tokens = expectedTokenAddresses('mainnet')
  return {
    network: 'mainnet' as const,
    chainId: expectedChainId('mainnet'),
    usdtAddress: tokens.usdt,
    usdcAddress: tokens.usdc,
    feeAddress: CRITICAL_CONFIG.fee.feeAddress,
    verifierPublicKeyHex: CRITICAL_CONFIG.fee.verifierPublicKeyHex,
  }
}

describe('item 12 hardcoded critical config and pre-sign verification', () => {
  it('freezes the trusted chain IDs, contracts, and fee constants', () => {
    assert.equal(Object.isFrozen(CRITICAL_CONFIG), true)
    assert.equal(CRITICAL_CONFIG.chainId.baseMainnet, 8453)
    assert.equal(CRITICAL_CONFIG.chainId.baseSepolia, 84532)
    assert.equal(CRITICAL_CONFIG.contracts.feeRouterV1BaseSepolia, '0x7b0812aa3cF2D3f11F4C6E1B997b02e8CE94717E')
    assert.equal(CRITICAL_CONFIG.contracts.usdtBaseMainnet, '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2')
    assert.equal(CRITICAL_CONFIG.contracts.usdcBaseMainnet, '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913')
    assert.equal(CRITICAL_CONFIG.contracts.mockUsdtBaseSepolia, '0x1380c6252Ea6d9D6291E7848920E2B9577379825')
    assert.equal(CRITICAL_CONFIG.contracts.mockUsdcBaseSepolia, '0xe01D167Bedd8860ac54a8D5ADC86895602FBfEA0')
  })

  it('allows signing when runtime values match the hardcoded constants', () => {
    const signed = guardSign(mainnetRuntime(), () => 'signed')
    assert.equal(signed, 'signed')
  })

  it('rejects signing immediately when chainId is tampered', () => {
    let signed = false
    assert.throws(
      () => guardSign({ ...mainnetRuntime(), chainId: 1 }, () => {
        signed = true
        return 'signed'
      }),
      (error: unknown) => error instanceof PreSignError && error.message.includes('chainId mismatch'),
    )
    assert.equal(signed, false)
  })

  it('rejects signing when a contract or fee address is tampered', () => {
    assert.throws(
      () => assertPreSignConsistency({
        ...mainnetRuntime(),
        usdtAddress: '0x0000000000000000000000000000000000000001',
      }),
      (error: unknown) => error instanceof Error && error.message.includes(PRE_SIGN_REJECTED),
    )
    assert.throws(
      () => assertPreSignConsistency({
        ...mainnetRuntime(),
        feeAddress: '0x0000000000000000000000000000000000000002',
      }),
      (error: unknown) => error instanceof PreSignError && error.message.includes('fee address mismatch'),
    )
    assert.throws(
      () => assertPreSignConsistency({
        network: 'testnet',
        chainId: 84532,
        usdtAddress: CRITICAL_CONFIG.contracts.mockUsdtBaseSepolia,
        usdcAddress: CRITICAL_CONFIG.contracts.mockUsdcBaseSepolia,
        feeRouterAddress: '0x0000000000000000000000000000000000000003',
        feeAddress: CRITICAL_CONFIG.fee.feeAddress,
      }),
      (error: unknown) => error instanceof PreSignError && error.message.includes('FeeRouter'),
    )
  })
})
