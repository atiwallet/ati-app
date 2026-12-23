import { getAddress } from 'viem'
import { loadNetwork } from './chain'
import { expectedTokenAddresses } from './criticalConfig'

export type NetworkId =
  | 'base'
  | 'ethereum'
  | 'bsc'
  | 'arbitrum'
  | 'optimism'
  | 'polygon'
  | 'avalanche'
  | 'solana'
  | 'bitcoin'

export type ChainKind = 'evm' | 'solana' | 'bitcoin'

export type NetworkInfo = {
  id: NetworkId
  name: string
  shortName: string
  kind: ChainKind
  chainId: number | null
  nativeSymbol: string
}

export type TokenInfo = {
  id: string
  networkId: NetworkId
  symbol: string
  name: string
  decimals: number
  address: string | null
  native: boolean
  custom: boolean
}

export type CustomTokenInput = {
  networkId: NetworkId
  address: string
  symbol: string
  decimals?: number | string
  name?: string
}

const CUSTOM_TOKENS_KEY = 'ati:custom-tokens'
export const DEFAULT_NETWORK_ID: NetworkId = 'base'
export const DEFAULT_TOKEN_SYMBOL = 'USDT'
export const DEFAULT_CUSTOM_DECIMALS = 18

export const NETWORKS: readonly NetworkInfo[] = [
  { id: 'base', name: 'Base', shortName: 'Base', kind: 'evm', chainId: 8453, nativeSymbol: 'ETH' },
  { id: 'ethereum', name: 'Ethereum', shortName: 'ETH', kind: 'evm', chainId: 1, nativeSymbol: 'ETH' },
  { id: 'bsc', name: 'BNB Smart Chain', shortName: 'BSC', kind: 'evm', chainId: 56, nativeSymbol: 'BNB' },
  { id: 'arbitrum', name: 'Arbitrum', shortName: 'ARB', kind: 'evm', chainId: 42161, nativeSymbol: 'ETH' },
  { id: 'optimism', name: 'Optimism', shortName: 'OP', kind: 'evm', chainId: 10, nativeSymbol: 'ETH' },
  { id: 'polygon', name: 'Polygon', shortName: 'POL', kind: 'evm', chainId: 137, nativeSymbol: 'POL' },
  { id: 'avalanche', name: 'Avalanche', shortName: 'AVAX', kind: 'evm', chainId: 43114, nativeSymbol: 'AVAX' },
  { id: 'solana', name: 'Solana', shortName: 'SOL', kind: 'solana', chainId: null, nativeSymbol: 'SOL' },
  { id: 'bitcoin', name: 'Bitcoin', shortName: 'BTC', kind: 'bitcoin', chainId: null, nativeSymbol: 'BTC' },
]

type BuiltinToken = {
  symbol: string
  name: string
  decimals: number
  address: string | null
}

const BUILTIN_TOKENS: Record<NetworkId, readonly BuiltinToken[]> = {
  base: [
    { symbol: 'USDT', name: 'Tether USD', decimals: 6, address: '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2' },
    { symbol: 'USDC', name: 'USD Coin', decimals: 6, address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' },
    { symbol: 'ETH', name: 'Ether', decimals: 18, address: null },
    { symbol: 'WETH', name: 'Wrapped Ether', decimals: 18, address: '0x4200000000000000000000000000000000000006' },
    { symbol: 'cbBTC', name: 'Coinbase Wrapped BTC', decimals: 8, address: '0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf' },
    { symbol: 'DAI', name: 'Dai Stablecoin', decimals: 18, address: '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb' },
  ],
  ethereum: [
    { symbol: 'USDT', name: 'Tether USD', decimals: 6, address: '0xdAC17F958D2ee523a2206206994597C13D831ec7' },
    { symbol: 'USDC', name: 'USD Coin', decimals: 6, address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
    { symbol: 'ETH', name: 'Ether', decimals: 18, address: null },
    { symbol: 'WETH', name: 'Wrapped Ether', decimals: 18, address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2' },
    { symbol: 'WBTC', name: 'Wrapped BTC', decimals: 8, address: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599' },
    { symbol: 'DAI', name: 'Dai Stablecoin', decimals: 18, address: '0x6B175474E89094C44Da98b954EedeAC495271d0F' },
    { symbol: 'LINK', name: 'Chainlink', decimals: 18, address: '0x514910771AF9Ca656af840dff83E8264EcF986CA' },
    { symbol: 'UNI', name: 'Uniswap', decimals: 18, address: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984' },
  ],
  bsc: [
    { symbol: 'USDT', name: 'Tether USD', decimals: 18, address: '0x55d398326f99059fF775485246999027B3197955' },
    { symbol: 'USDC', name: 'USD Coin', decimals: 18, address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d' },
    { symbol: 'BNB', name: 'BNB', decimals: 18, address: null },
    { symbol: 'ETH', name: 'Ethereum Token', decimals: 18, address: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8' },
    { symbol: 'BTCB', name: 'BTCB Token', decimals: 18, address: '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c' },
    { symbol: 'DAI', name: 'Dai Token', decimals: 18, address: '0x1AF3F329e8BE154074D8769D1FFa4eE058B1DBc3' },
    { symbol: 'LINK', name: 'Chainlink Token', decimals: 18, address: '0xF8A0BF9cF54Bb92F17374d9e9A321E6a111a51bD' },
    { symbol: 'UNI', name: 'Uniswap', decimals: 18, address: '0xBf5140A22578168FD562DCcF235E5D43A02ce9B1' },
  ],
  arbitrum: [
    { symbol: 'USDT', name: 'Tether USD', decimals: 6, address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9' },
    { symbol: 'USDC', name: 'USD Coin', decimals: 6, address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831' },
    { symbol: 'ETH', name: 'Ether', decimals: 18, address: null },
    { symbol: 'WETH', name: 'Wrapped Ether', decimals: 18, address: '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1' },
    { symbol: 'ARB', name: 'Arbitrum', decimals: 18, address: '0x912CE59144191C1204E64559FE8253a0e49E6548' },
    { symbol: 'WBTC', name: 'Wrapped BTC', decimals: 8, address: '0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f' },
    { symbol: 'DAI', name: 'Dai Stablecoin', decimals: 18, address: '0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1' },
    { symbol: 'LINK', name: 'Chainlink', decimals: 18, address: '0xf97f4df75117a78c1A5a0DBb814Af92458539FB4' },
    { symbol: 'UNI', name: 'Uniswap', decimals: 18, address: '0xFa7F8980b0f1E64A2062791cc3b0871572f1F7f0' },
  ],
  optimism: [
    { symbol: 'USDT', name: 'Tether USD', decimals: 6, address: '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58' },
    { symbol: 'USDC', name: 'USD Coin', decimals: 6, address: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85' },
    { symbol: 'ETH', name: 'Ether', decimals: 18, address: null },
    { symbol: 'WETH', name: 'Wrapped Ether', decimals: 18, address: '0x4200000000000000000000000000000000000006' },
    { symbol: 'OP', name: 'Optimism', decimals: 18, address: '0x4200000000000000000000000000000000000042' },
    { symbol: 'WBTC', name: 'Wrapped BTC', decimals: 8, address: '0x68f180fcCe6836688e9084f035309E29Bf0A2095' },
    { symbol: 'DAI', name: 'Dai Stablecoin', decimals: 18, address: '0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1' },
    { symbol: 'LINK', name: 'Chainlink', decimals: 18, address: '0x350a791Bfc2C21F9Ed5d10980Dad2e2638ffa7f6' },
  ],
  polygon: [
    { symbol: 'USDT', name: 'Tether USD', decimals: 6, address: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F' },
    { symbol: 'USDC', name: 'USD Coin', decimals: 6, address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359' },
    { symbol: 'POL', name: 'POL (MATIC)', decimals: 18, address: null },
    { symbol: 'WETH', name: 'Wrapped Ether', decimals: 18, address: '0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619' },
    { symbol: 'WBTC', name: 'Wrapped BTC', decimals: 8, address: '0x1BFD67037B42Cf73acF2047067bd4F2C47D9BfD6' },
    { symbol: 'DAI', name: 'Dai Stablecoin', decimals: 18, address: '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063' },
    { symbol: 'LINK', name: 'Chainlink', decimals: 18, address: '0x53E0bca35eC356BD5ddDFebbD1Fc0fD03FaBad39' },
    { symbol: 'UNI', name: 'Uniswap', decimals: 18, address: '0xb33EaAd8d922B1083446DC23f610c2567fB5180f' },
  ],
  avalanche: [
    { symbol: 'USDT', name: 'Tether USD', decimals: 6, address: '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7' },
    { symbol: 'USDC', name: 'USD Coin', decimals: 6, address: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E' },
    { symbol: 'AVAX', name: 'Avalanche', decimals: 18, address: null },
    { symbol: 'WETH', name: 'Wrapped Ether', decimals: 18, address: '0x49D5c2BdFfac6CE2BFdB6640F4F80f226bc10bAB' },
    { symbol: 'BTC', name: 'Bitcoin', decimals: 8, address: '0x152b9d0FdC40C096757F570A51E494bd4b943E50' },
    { symbol: 'DAI', name: 'Dai Stablecoin', decimals: 18, address: '0xd586E7F844cEa2F87f50152665BCbc2C279D8d70' },
    { symbol: 'LINK', name: 'Chainlink', decimals: 18, address: '0x5947BB275c521040051D82396192181b413227A3' },
  ],
  solana: [
    { symbol: 'USDT', name: 'Tether USD', decimals: 6, address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB' },
    { symbol: 'USDC', name: 'USD Coin', decimals: 6, address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' },
    { symbol: 'SOL', name: 'Solana', decimals: 9, address: null },
  ],
  bitcoin: [{ symbol: 'BTC', name: 'Bitcoin', decimals: 8, address: null }],
}

function builtinId(networkId: NetworkId, symbol: string) {
  return `${networkId}:${symbol}`
}

function customId(networkId: NetworkId, address: string) {
  return `custom:${networkId}:${address.toLowerCase()}`
}

export function getNetwork(id: NetworkId): NetworkInfo {
  return NETWORKS.find(item => item.id === id) ?? NETWORKS[0]
}

export function isNetworkId(value: string): value is NetworkId {
  return NETWORKS.some(item => item.id === value)
}

export function networkChainId(networkId: NetworkId): number | null {
  const network = getNetwork(networkId)
  if (network.kind !== 'evm') return null
  if (networkId === 'base' && loadNetwork() === 'testnet') return 84532
  return network.chainId
}

export function isEvmContractAddress(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value.trim())
}

export function normalizeEvmContractAddress(value: string): string | null {
  const trimmed = value.trim()
  if (!isEvmContractAddress(trimmed)) return null
  try {
    return getAddress(trimmed)
  } catch {
    return null
  }
}

export function normalizeTokenSymbol(value: string): string | null {
  const symbol = value.trim().toUpperCase()
  if (!/^[A-Z0-9]{1,12}$/.test(symbol)) return null
  return symbol
}

export function normalizeTokenDecimals(value: number | string | undefined): number | null {
  if (value == null || value === '') return DEFAULT_CUSTOM_DECIMALS
  const decimals = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) return null
  return decimals
}

function toToken(networkId: NetworkId, token: BuiltinToken, custom = false, id?: string): TokenInfo {
  return {
    id: id ?? builtinId(networkId, token.symbol),
    networkId,
    symbol: token.symbol,
    name: token.name,
    decimals: token.decimals,
    address: token.address,
    native: token.address == null,
    custom,
  }
}

function builtinTokensFor(networkId: NetworkId): TokenInfo[] {
  const tokens = BUILTIN_TOKENS[networkId].map(token => toToken(networkId, token))
  if (networkId !== 'base' || loadNetwork() !== 'testnet') return tokens
  const mocks = expectedTokenAddresses('testnet')
  return tokens.map(token => {
    if (token.symbol === 'USDT') return { ...token, address: mocks.usdt, name: 'Mock USDT' }
    if (token.symbol === 'USDC') return { ...token, address: mocks.usdc, name: 'Mock USDC' }
    return token
  })
}

type StoredCustomToken = {
  id: string
  networkId: NetworkId
  address: string
  symbol: string
  name: string
  decimals: number
}

function readCustomTokens(): StoredCustomToken[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TOKENS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as StoredCustomToken[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(item => (
      item
      && typeof item.id === 'string'
      && isNetworkId(item.networkId)
      && typeof item.address === 'string'
      && typeof item.symbol === 'string'
      && typeof item.decimals === 'number'
    ))
  } catch {
    return []
  }
}

function writeCustomTokens(tokens: StoredCustomToken[]) {
  localStorage.setItem(CUSTOM_TOKENS_KEY, JSON.stringify(tokens))
}

export function listCustomTokens(networkId?: NetworkId): TokenInfo[] {
  return readCustomTokens()
    .filter(item => (networkId ? item.networkId === networkId : true))
    .map(item => toToken(item.networkId, {
      symbol: item.symbol,
      name: item.name,
      decimals: item.decimals,
      address: item.address,
    }, true, item.id))
}

export function listTokens(networkId: NetworkId): TokenInfo[] {
  const builtin = builtinTokensFor(networkId)
  const seen = new Set(builtin.map(token => (token.address ?? token.symbol).toLowerCase()))
  const custom = listCustomTokens(networkId).filter(token => {
    const key = (token.address ?? token.symbol).toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  return [...custom, ...builtin]
}

export function findToken(networkId: NetworkId, tokenId: string): TokenInfo | null {
  return listTokens(networkId).find(token => token.id === tokenId) ?? null
}

export function defaultToken(networkId: NetworkId = DEFAULT_NETWORK_ID): TokenInfo {
  const tokens = listTokens(networkId)
  return tokens.find(token => token.symbol === DEFAULT_TOKEN_SYMBOL) ?? tokens[0]
}

export function pickTokenForNetwork(networkId: NetworkId, previous?: TokenInfo | null): TokenInfo {
  const tokens = listTokens(networkId)
  if (previous) {
    const sameId = tokens.find(token => token.id === previous.id)
    if (sameId) return sameId
    const sameSymbol = tokens.find(token => token.symbol === previous.symbol)
    if (sameSymbol) return sameSymbol
  }
  return defaultToken(networkId)
}

export type AddCustomTokenResult =
  | { ok: true; token: TokenInfo }
  | { ok: false; error: 'network' | 'address' | 'symbol' | 'decimals' | 'duplicate' | 'solana' }

export function addCustomToken(input: CustomTokenInput): AddCustomTokenResult {
  if (!isNetworkId(input.networkId)) return { ok: false, error: 'network' }
  const network = getNetwork(input.networkId)
  if (network.kind !== 'evm') return { ok: false, error: 'solana' }
  const address = normalizeEvmContractAddress(input.address)
  if (!address) return { ok: false, error: 'address' }
  const symbol = normalizeTokenSymbol(input.symbol)
  if (!symbol) return { ok: false, error: 'symbol' }
  const decimals = normalizeTokenDecimals(input.decimals)
  if (decimals == null) return { ok: false, error: 'decimals' }

  const existing = listTokens(input.networkId)
  if (existing.some(token => token.address?.toLowerCase() === address.toLowerCase())) {
    return { ok: false, error: 'duplicate' }
  }

  const stored: StoredCustomToken = {
    id: customId(input.networkId, address),
    networkId: input.networkId,
    address,
    symbol,
    name: input.name?.trim() || symbol,
    decimals,
  }
  writeCustomTokens([...readCustomTokens(), stored])
  return { ok: true, token: toToken(stored.networkId, stored, true, stored.id) }
}

export function removeCustomToken(tokenId: string): boolean {
  const current = readCustomTokens()
  const next = current.filter(item => item.id !== tokenId)
  if (next.length === current.length) return false
  writeCustomTokens(next)
  return true
}

export function clearCustomTokens() {
  localStorage.removeItem(CUSTOM_TOKENS_KEY)
}
