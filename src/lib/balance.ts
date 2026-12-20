import { loadNetwork, type Network } from './chain'

export type TokenBalances = {
  eth: string
  usdt: string
  btc: string
  ethAmount: number
  usdtAmount: number
  btcAmount: number
}

export type BalanceSnapshot = TokenBalances & {
  ok: boolean
  ethUsd: number | null
}

const RPCS: Record<Network, string[]> = {
  mainnet: [
    'https://ethereum-rpc.publicnode.com',
    'https://mainnet.gateway.tenderly.co',
    'https://eth-mainnet.public.blastapi.io',
    'https://rpc.flashbots.net',
    'https://cloudflare-eth.com',
    'https://eth.drpc.org',
  ],
  testnet: [
    'https://ethereum-sepolia-rpc.publicnode.com',
    'https://sepolia.gateway.tenderly.co',
    'https://sepolia.drpc.org',
    'https://rpc.sepolia.org',
  ],
}

const TOKENS: Record<Network, { usdt?: { address: `0x${string}`; decimals: number }; btc?: { address: `0x${string}`; decimals: number } }> = {
  mainnet: {
    usdt: { address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', decimals: 6 },
    btc: { address: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', decimals: 8 },
  },
  testnet: {},
}

const RPC_TIMEOUT_MS = 7000
const BALANCE_OF = '0x70a08231'

function isAddress(value: string): value is `0x${string}` {
  return /^0x[0-9a-fA-F]{40}$/.test(value)
}

function padAddress(address: string) {
  return address.toLowerCase().replace(/^0x/, '').padStart(64, '0')
}

async function rpcCall(url: string, method: string, params: unknown[], signal: AbortSignal) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal,
  })
  if (!response.ok) throw new Error(`rpc ${response.status}`)
  const body = await response.json() as { result?: string; error?: { message?: string } }
  if (body.error || typeof body.result !== 'string') throw new Error(body.error?.message || 'rpc error')
  return body.result
}

async function withFallback(network: Network, method: string, params: unknown[], signal: AbortSignal) {
  let lastError: unknown
  for (const url of RPCS[network]) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    const timeout = new AbortController()
    const timer = window.setTimeout(() => timeout.abort(), RPC_TIMEOUT_MS)
    const onAbort = () => timeout.abort()
    signal.addEventListener('abort', onAbort)
    try {
      return await rpcCall(url, method, params, timeout.signal)
    } catch (error) {
      lastError = error
    } finally {
      window.clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
    }
  }
  throw lastError instanceof Error ? lastError : new Error('rpc unavailable')
}

function formatUnits(raw: bigint, decimals: number, minFraction: number, maxFraction: number) {
  const negative = raw < 0n
  const value = negative ? -raw : raw
  const base = 10n ** BigInt(decimals)
  const whole = value / base
  const fraction = value % base
  let frac = fraction.toString().padStart(decimals, '0').slice(0, maxFraction)
  while (frac.length > minFraction && frac.endsWith('0')) frac = frac.slice(0, -1)
  if (frac.length < minFraction) frac = frac.padEnd(minFraction, '0')
  const text = `${whole.toString()}.${frac}`
  return negative ? `-${text}` : text
}

export function formatEth(wei: bigint) {
  if (wei === 0n) return '0.00'
  const eth = Number(wei) / 1e18
  const maxFraction = eth > 0 && eth < 0.000001 ? 8 : eth < 1 ? 6 : 4
  return formatUnits(wei, 18, 2, maxFraction)
}

export function formatToken(raw: bigint, decimals: number) {
  if (raw === 0n) return '0.00'
  return formatUnits(raw, decimals, 2, Math.min(decimals, 6))
}

function unitsToNumber(raw: bigint, decimals: number) {
  return Number(raw) / 10 ** decimals
}

async function readEthUsd(signal: AbortSignal) {
  const sources = [
    'https://api.coinbase.com/v2/prices/ETH-USD/spot',
    'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd',
  ]
  for (const url of sources) {
    try {
      const response = await fetch(url, { signal })
      if (!response.ok) continue
      const body = await response.json() as { data?: { amount?: string }; ethereum?: { usd?: number } }
      const price = Number(body.data?.amount ?? body.ethereum?.usd)
      if (Number.isFinite(price) && price > 0) return price
    } catch {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    }
  }
  return null
}

async function readToken(network: Network, token: { address: `0x${string}`; decimals: number } | undefined, owner: string, signal: AbortSignal) {
  if (!token) return 0n
  try {
    const result = await withFallback(network, 'eth_call', [{
      to: token.address,
      data: `${BALANCE_OF}${padAddress(owner)}`,
    }, 'latest'], signal)
    return BigInt(result)
  } catch {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    return 0n
  }
}

export async function fetchHomeBalances(address: string, signal: AbortSignal): Promise<BalanceSnapshot> {
  const empty: BalanceSnapshot = {
    ok: false,
    eth: '0.00',
    usdt: '0.00',
    btc: '0.00',
    ethAmount: 0,
    usdtAmount: 0,
    btcAmount: 0,
    ethUsd: null,
  }
  if (!isAddress(address) || navigator.onLine === false) return empty

  const network = loadNetwork()
  try {
    const weiHex = await withFallback(network, 'eth_getBalance', [address, 'latest'], signal)
    const wei = BigInt(weiHex)
    const tokens = TOKENS[network]
    const [usdtRaw, btcRaw, ethUsd] = await Promise.all([
      readToken(network, tokens.usdt, address, signal),
      readToken(network, tokens.btc, address, signal),
      readEthUsd(signal),
    ])
    return {
      ok: true,
      eth: formatEth(wei),
      usdt: formatToken(usdtRaw, tokens.usdt?.decimals ?? 6),
      btc: formatToken(btcRaw, tokens.btc?.decimals ?? 8),
      ethAmount: unitsToNumber(wei, 18),
      usdtAmount: unitsToNumber(usdtRaw, tokens.usdt?.decimals ?? 6),
      btcAmount: unitsToNumber(btcRaw, tokens.btc?.decimals ?? 8),
      ethUsd,
    }
  } catch {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    return empty
  }
}

export function portfolioUsd(snapshot: BalanceSnapshot) {
  if (snapshot.ethUsd == null) return snapshot.usdtAmount > 0 ? snapshot.usdtAmount : null
  return snapshot.usdtAmount + snapshot.ethAmount * snapshot.ethUsd
}
