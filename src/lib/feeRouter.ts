import {
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  formatUnits,
  http,
  parseUnits,
  type Address,
  type Hex,
} from 'viem'
import { baseSepolia } from 'viem/chains'
import { CRITICAL_CONFIG, expectedFeeRouter } from './criticalConfig'
import { DUAL_RPCS } from './dualRpc'
import { loadNetwork } from './chain'
import { getAccount } from './lock'

export const APPROVE_FAILED_MESSAGE = '授权失败，未扣款'

export const FEE_ROUTER_V1_ABI = [
  {
    type: 'function',
    name: 'payTokenExact',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'token', type: 'address' },
      { name: 'to', type: 'address' },
      { name: 'net', type: 'uint256' },
      { name: 'feeTo', type: 'address' },
      { name: 'fee', type: 'uint256' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'payETH',
    stateMutability: 'payable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'net', type: 'uint256' },
      { name: 'feeTo', type: 'address' },
      { name: 'fee', type: 'uint256' },
    ],
    outputs: [],
  },
] as const

const ERC20_ABI = [
  {
    type: 'function',
    name: 'approve',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ type: 'bool' }],
  },
  {
    type: 'function',
    name: 'transfer',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ type: 'bool' }],
  },
] as const

export type FeeRoutePlan =
  | { mode: 'direct'; net: bigint; total: bigint }
  | { mode: 'feeRouter'; net: bigint; fee: bigint; total: bigint }

export function scaleFeeThreshold(decimals: number): bigint {
  const ref = BigInt(CRITICAL_CONFIG.fee.serviceMinNetUnits6)
  if (decimals === 6) return ref
  if (decimals > 6) return ref * 10n ** BigInt(decimals - 6)
  return ref / 10n ** BigInt(6 - decimals)
}

export function serviceFeeFromNet(net: bigint): bigint {
  if (net <= 0n) return 0n
  return (net * BigInt(CRITICAL_CONFIG.fee.serviceFeeBps)) / 10_000n
}

export function planFeeRoute(net: bigint, decimals: number): FeeRoutePlan {
  const threshold = scaleFeeThreshold(decimals)
  if (net < threshold) {
    return { mode: 'direct', net, total: net }
  }
  const fee = serviceFeeFromNet(net)
  return { mode: 'feeRouter', net, fee, total: net + fee }
}

export function parseHumanAmount(value: string, decimals: number): bigint | null {
  const trimmed = value.trim()
  if (!trimmed || !/^\d+(\.\d+)?$/.test(trimmed)) return null
  try {
    return parseUnits(trimmed, decimals)
  } catch {
    return null
  }
}

export function formatHumanAmount(units: bigint, decimals: number, maxFrac = 6): string {
  const raw = formatUnits(units, decimals)
  if (!raw.includes('.')) return raw
  const [whole, frac] = raw.split('.')
  const clipped = frac.slice(0, maxFrac).replace(/0+$/, '')
  return clipped.length ? `${whole}.${clipped}` : whole
}

export function baseSepoliaRpcUrl(): string {
  return DUAL_RPCS.testnet[0]
}

export function canBroadcastOnTestnetBase(): boolean {
  return loadNetwork() === 'testnet' && expectedFeeRouter('testnet') != null
}

function clients() {
  const account = getAccount()
  if (!account) throw new Error('Wallet is locked')
  const rpc = baseSepoliaRpcUrl()
  const transport = http(rpc)
  const publicClient = createPublicClient({ chain: baseSepolia, transport })
  const walletClient = createWalletClient({ account, chain: baseSepolia, transport })
  return { account, publicClient, walletClient }
}

export async function estimateTestnetSendGas(input: {
  tokenAddress: Address | null
  recipient: Address
  plan: FeeRoutePlan
  feeAddress: Address
}): Promise<bigint> {
  const { account, publicClient } = clients()
  const router = expectedFeeRouter('testnet') as Address

  if (input.tokenAddress == null) {
    if (input.plan.mode === 'direct') {
      return publicClient.estimateGas({
        account: account.address,
        to: input.recipient,
        value: input.plan.net,
      })
    }
    const value = input.plan.total
    return publicClient.estimateContractGas({
      account: account.address,
      address: router,
      abi: FEE_ROUTER_V1_ABI,
      functionName: 'payETH',
      args: [input.recipient, input.plan.net, input.feeAddress, input.plan.fee],
      value,
    })
  }

  if (input.plan.mode === 'direct') {
    return publicClient.estimateContractGas({
      account: account.address,
      address: input.tokenAddress,
      abi: ERC20_ABI,
      functionName: 'transfer',
      args: [input.recipient, input.plan.net],
    })
  }

  const approveGas = await publicClient.estimateContractGas({
    account: account.address,
    address: input.tokenAddress,
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [router, input.plan.total],
  })
  const payGas = await publicClient.estimateContractGas({
    account: account.address,
    address: router,
    abi: FEE_ROUTER_V1_ABI,
    functionName: 'payTokenExact',
    args: [input.tokenAddress, input.recipient, input.plan.net, input.feeAddress, input.plan.fee],
  })
  return approveGas + payGas
}

export type SendResult = { hashes: Hex[] }

export async function executeTestnetSend(input: {
  tokenAddress: Address | null
  recipient: Address
  plan: FeeRoutePlan
  feeAddress: Address
}): Promise<SendResult> {
  const { publicClient, walletClient } = clients()
  const router = expectedFeeRouter('testnet') as Address
  const hashes: Hex[] = []

  if (input.tokenAddress == null) {
    if (input.plan.mode === 'direct') {
      const hash = await walletClient.sendTransaction({
        to: input.recipient,
        value: input.plan.net,
      })
      hashes.push(hash)
      await publicClient.waitForTransactionReceipt({ hash })
      return { hashes }
    }
    const value = input.plan.total
    const hash = await walletClient.writeContract({
      address: router,
      abi: FEE_ROUTER_V1_ABI,
      functionName: 'payETH',
      args: [input.recipient, input.plan.net, input.feeAddress, input.plan.fee],
      value,
    })
    hashes.push(hash)
    await publicClient.waitForTransactionReceipt({ hash })
    return { hashes }
  }

  if (input.plan.mode === 'direct') {
    const hash = await walletClient.writeContract({
      address: input.tokenAddress,
      abi: ERC20_ABI,
      functionName: 'transfer',
      args: [input.recipient, input.plan.net],
    })
    hashes.push(hash)
    await publicClient.waitForTransactionReceipt({ hash })
    return { hashes }
  }

  let approveHash: Hex
  try {
    approveHash = await walletClient.writeContract({
      address: input.tokenAddress,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [router, input.plan.total],
    })
  } catch {
    throw new Error(APPROVE_FAILED_MESSAGE)
  }

  const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveHash })
  if (approveReceipt.status !== 'success') {
    throw new Error(APPROVE_FAILED_MESSAGE)
  }
  hashes.push(approveHash)

  const payHash = await walletClient.writeContract({
    address: router,
    abi: FEE_ROUTER_V1_ABI,
    functionName: 'payTokenExact',
    args: [input.tokenAddress, input.recipient, input.plan.net, input.feeAddress, input.plan.fee],
  })
  hashes.push(payHash)
  await publicClient.waitForTransactionReceipt({ hash: payHash })
  return { hashes }
}

export function explorerTxUrl(hash: Hex): string {
  return `https://sepolia.basescan.org/tx/${hash}`
}

export function isApproveFailure(error: unknown): boolean {
  return error instanceof Error && error.message === APPROVE_FAILED_MESSAGE
}

export function encodePayTokenExactCalldata(
  token: Address,
  to: Address,
  net: bigint,
  feeTo: Address,
  fee: bigint,
): Hex {
  return encodeFunctionData({
    abi: FEE_ROUTER_V1_ABI,
    functionName: 'payTokenExact',
    args: [token, to, net, feeTo, fee],
  })
}