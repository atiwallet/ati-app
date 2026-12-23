import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  addCustomToken,
  defaultToken,
  listCustomTokens,
  listTokens,
  networkChainId,
  pickTokenForNetwork,
  removeCustomToken,
  NETWORKS,
} from '../src/lib/tokens'
import { eip681ReceiveUri } from '../src/lib/receiveQr'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() { return this.data.size }
  clear() { this.data.clear() }
  getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null }
  key(index: number) { return [...this.data.keys()][index] ?? null }
  removeItem(key: string) { this.data.delete(key) }
  setItem(key: string, value: string) { this.data.set(key, String(value)) }
}

describe('token and network registry', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults to USDT on Base and lists the requested networks', () => {
    expect(NETWORKS.map(item => item.id)).toEqual([
      'base',
      'ethereum',
      'bsc',
      'arbitrum',
      'optimism',
      'polygon',
      'avalanche',
      'solana',
      'bitcoin',
    ])
    expect(defaultToken().symbol).toBe('USDT')
    expect(defaultToken().networkId).toBe('base')
    expect(networkChainId('base')).toBe(8453)
    expect(networkChainId('ethereum')).toBe(1)
    expect(networkChainId('solana')).toBeNull()
    expect(networkChainId('bitcoin')).toBeNull()
  })

  it('uses Base Sepolia when the app network is testnet', () => {
    localStorage.setItem('chain:network', 'testnet')
    expect(networkChainId('base')).toBe(84532)
    const usdt = listTokens('base').find(token => token.symbol === 'USDT')
    expect(usdt?.address).toBe('0x1380c6252Ea6d9D6291E7848920E2B9577379825')
  })

  it('includes major built-in assets on each network', () => {
    expect(listTokens('ethereum').map(token => token.symbol)).toEqual(
      expect.arrayContaining(['USDT', 'USDC', 'ETH', 'WBTC', 'WETH', 'DAI', 'LINK', 'UNI']),
    )
    expect(listTokens('bsc').map(token => token.symbol)).toEqual(
      expect.arrayContaining(['USDT', 'USDC', 'BNB']),
    )
    expect(listTokens('polygon').some(token => token.symbol === 'POL')).toBe(true)
    expect(listTokens('solana').map(token => token.symbol)).toEqual(
      expect.arrayContaining(['USDT', 'USDC', 'SOL']),
    )
  })

  it('adds, lists, and removes custom EVM tokens in localStorage', () => {
    const added = addCustomToken({
      networkId: 'base',
      address: '0x1111111111111111111111111111111111111111',
      symbol: 'atk',
      decimals: 8,
    })
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(added.token.symbol).toBe('ATK')
    expect(added.token.custom).toBe(true)
    expect(listCustomTokens('base')).toHaveLength(1)
    expect(listTokens('base').some(token => token.symbol === 'ATK')).toBe(true)

    expect(addCustomToken({
      networkId: 'base',
      address: 'not-an-address',
      symbol: 'BAD',
    }).ok).toBe(false)

    expect(removeCustomToken(added.token.id)).toBe(true)
    expect(listCustomTokens('base')).toHaveLength(0)
  })

  it('keeps a matching symbol when switching networks', () => {
    const usdt = defaultToken('base')
    expect(pickTokenForNetwork('ethereum', usdt).symbol).toBe('USDT')
    expect(pickTokenForNetwork('solana', usdt).networkId).toBe('solana')
  })

  it('builds an EIP-681 receive URI with the selected chain id', () => {
    const address = '0x2222222222222222222222222222222222222222'
    expect(eip681ReceiveUri(address, 1)).toBe(`ethereum:${address}@1`)
    expect(eip681ReceiveUri(address, 8453)).toBe(`ethereum:${address}@8453`)
  })
})
