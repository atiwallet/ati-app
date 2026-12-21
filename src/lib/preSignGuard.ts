import {
  CRITICAL_CONFIG,
  expectedChainId,
  expectedFeeRouter,
  expectedTokenAddresses,
  type TrustedNetwork,
} from './criticalConfig'

export const PRE_SIGN_REJECTED =
  'Pre-sign verification failed. Runtime chain or contract values do not match the hardcoded trusted configuration. Signing was rejected.'

export class PreSignError extends Error {
  constructor(message = PRE_SIGN_REJECTED) {
    super(message)
    this.name = 'PreSignError'
  }
}

export type PreSignRuntimeValues = {
  network: TrustedNetwork
  chainId: number | string
  usdtAddress?: string
  usdcAddress?: string
  feeRouterAddress?: string | null
  feeAddress?: string
  verifierPublicKeyHex?: string
}

function sameAddress(left: string | undefined, right: string): boolean {
  return typeof left === 'string' && left.toLowerCase() === right.toLowerCase()
}

function asChainId(value: number | string): number | null {
  if (typeof value === 'number' && Number.isInteger(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = value.startsWith('0x') ? Number.parseInt(value, 16) : Number(value)
    return Number.isInteger(parsed) ? parsed : null
  }
  return null
}

export function assertPreSignConsistency(runtime: PreSignRuntimeValues): void {
  const expectedId = expectedChainId(runtime.network)
  const chainId = asChainId(runtime.chainId)
  if (chainId !== expectedId) {
    throw new PreSignError(`${PRE_SIGN_REJECTED} chainId mismatch.`)
  }

  const tokens = expectedTokenAddresses(runtime.network)
  if (runtime.usdtAddress != null && !sameAddress(runtime.usdtAddress, tokens.usdt)) {
    throw new PreSignError(`${PRE_SIGN_REJECTED} USDT contract mismatch.`)
  }
  if (runtime.usdcAddress != null && !sameAddress(runtime.usdcAddress, tokens.usdc)) {
    throw new PreSignError(`${PRE_SIGN_REJECTED} USDC contract mismatch.`)
  }

  const feeRouter = expectedFeeRouter(runtime.network)
  if (runtime.feeRouterAddress && feeRouter && !sameAddress(runtime.feeRouterAddress, feeRouter)) {
    throw new PreSignError(`${PRE_SIGN_REJECTED} FeeRouter contract mismatch.`)
  }
  if (runtime.feeRouterAddress && !feeRouter) {
    throw new PreSignError(`${PRE_SIGN_REJECTED} FeeRouter is not trusted on this network.`)
  }

  if (runtime.feeAddress != null && !sameAddress(runtime.feeAddress, CRITICAL_CONFIG.fee.feeAddress)) {
    throw new PreSignError(`${PRE_SIGN_REJECTED} fee address mismatch.`)
  }

  if (
    runtime.verifierPublicKeyHex != null
    && runtime.verifierPublicKeyHex.toLowerCase() !== CRITICAL_CONFIG.fee.verifierPublicKeyHex
  ) {
    throw new PreSignError(`${PRE_SIGN_REJECTED} fee-config verifier mismatch.`)
  }
}

export function guardSign<T>(runtime: PreSignRuntimeValues, sign: () => T): T {
  assertPreSignConsistency(runtime)
  return sign()
}

export async function guardSignAsync<T>(runtime: PreSignRuntimeValues, sign: () => Promise<T>): Promise<T> {
  assertPreSignConsistency(runtime)
  return sign()
}
