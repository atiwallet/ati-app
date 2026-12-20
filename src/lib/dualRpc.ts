import { loadNetwork, type Network } from './chain'

export const RPC_MISMATCH_WARNING =
  'RPC sources disagree. Chain data may be inconsistent. Displayed balances are unchanged.'

export const DUAL_RPCS: Record<Network, readonly [string, string]> = {
  mainnet: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'],
  testnet: ['https://sepolia.base.org', 'https://base-sepolia-rpc.publicnode.com'],
}

export type DualRpcResult = {
  agreed: boolean
  warning: string | null
  primary: string | null
  secondary: string | null
  method: string
}

export type DualRpcRuntime = {
  fetch?: typeof fetch
  network?: Network
  forceMismatch?: boolean
}

async function rpcCall(url: string, method: string, params: unknown[], fetchImpl: typeof fetch): Promise<string> {
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
  if (!response.ok) throw new Error(`rpc ${response.status}`)
  const body = await response.json() as { result?: string; error?: { message?: string } }
  if (body.error || typeof body.result !== 'string') throw new Error(body.error?.message || 'rpc error')
  return body.result
}

export async function queryDualRpc(
  method: string,
  params: unknown[],
  runtime: DualRpcRuntime = {},
): Promise<DualRpcResult> {
  if (runtime.forceMismatch) {
    return {
      agreed: false,
      warning: RPC_MISMATCH_WARNING,
      primary: '0x1',
      secondary: '0x2',
      method,
    }
  }

  const fetchImpl = runtime.fetch ?? globalThis.fetch.bind(globalThis)
  const network = runtime.network ?? loadNetwork()
  const [primaryUrl, secondaryUrl] = DUAL_RPCS[network]

  const [primarySettled, secondarySettled] = await Promise.allSettled([
    rpcCall(primaryUrl, method, params, fetchImpl),
    rpcCall(secondaryUrl, method, params, fetchImpl),
  ])

  const primary = primarySettled.status === 'fulfilled' ? primarySettled.value : null
  const secondary = secondarySettled.status === 'fulfilled' ? secondarySettled.value : null

  if (primary == null || secondary == null) {
    return { agreed: true, warning: null, primary, secondary, method }
  }

  const agreed = primary.toLowerCase() === secondary.toLowerCase()
  return {
    agreed,
    warning: agreed ? null : RPC_MISMATCH_WARNING,
    primary,
    secondary,
    method,
  }
}

export async function verifyDualRpcReads(
  address: string | undefined,
  runtime: DualRpcRuntime = {},
): Promise<DualRpcResult> {
  const chain = await queryDualRpc('eth_chainId', [], runtime)
  if (!chain.agreed) return chain
  if (address && /^0x[0-9a-fA-F]{40}$/.test(address)) {
    return queryDualRpc('eth_getBalance', [address, 'latest'], runtime)
  }
  return chain
}

export function readRpcMismatchDemoFlag(search = typeof window === 'undefined' ? '' : window.location.search): boolean {
  return new URLSearchParams(search).get('rpcMismatch') === '1'
}
