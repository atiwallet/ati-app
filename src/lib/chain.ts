import { getAddress, keccak256, toBytes } from 'viem'
import { getActiveVaultKind } from './session'
import { load } from './store'
import type { Vault } from './vault'

export type Network = 'mainnet' | 'testnet'

const NETWORK_KEY = 'chain:network'
const DEV_OPEN_KEY = 'chain:dev-open'
const DEV_ON_KEY = 'chain:dev-on'
const MAIN_ADDR_KEY = 'chain:mainnet:addr'
const MAIN_BAL_KEY = 'chain:mainnet:balance'
const TEST_ADDR_KEY = 'chain:testnet:addr'
const TEST_BAL_KEY = 'chain:testnet:balance'
const ACTIVE_ADDR_KEY = 'chain:address'

export const APP_VERSION = 'v0.1.0'

function readNetwork(): Network {
  return localStorage.getItem(NETWORK_KEY) === 'testnet' ? 'testnet' : 'mainnet'
}

export function loadNetwork(): Network {
  return readNetwork()
}

export function saveNetwork(network: Network) {
  localStorage.setItem(NETWORK_KEY, network)
  syncActiveAddress()
}

export function loadDevOpen() {
  return localStorage.getItem(DEV_OPEN_KEY) === '1'
}

export function saveDevOpen(on: boolean) {
  localStorage.setItem(DEV_OPEN_KEY, on ? '1' : '0')
}

export function loadDevOn() {
  return localStorage.getItem(DEV_ON_KEY) === '1'
}

export function saveDevOn(on: boolean) {
  localStorage.setItem(DEV_ON_KEY, on ? '1' : '0')
}

function vaultMainAddress(): `0x${string}` | null {
  const kind = getActiveVaultKind() === 'decoy' ? 'decoy' : 'main'
  const vault = load(kind) as Vault | null
  return vault?.addr ?? null
}

function deriveTestnetAddress(main: `0x${string}`): `0x${string}` {
  const hash = keccak256(toBytes(`tr-testnet:${main.toLowerCase()}`))
  return getAddress(`0x${hash.slice(26)}`)
}

function ensureMainSnapshot() {
  const main = vaultMainAddress()
  if (!main) return null
  if (localStorage.getItem(MAIN_ADDR_KEY) !== main) {
    localStorage.setItem(MAIN_ADDR_KEY, main)
  }
  if (localStorage.getItem(MAIN_BAL_KEY) == null) {
    localStorage.setItem(MAIN_BAL_KEY, '0')
  }
  const test = deriveTestnetAddress(main)
  localStorage.setItem(TEST_ADDR_KEY, test)
  if (localStorage.getItem(TEST_BAL_KEY) == null) {
    localStorage.setItem(TEST_BAL_KEY, '0')
  }
  return { main, test }
}

function syncActiveAddress() {
  const snap = ensureMainSnapshot()
  if (!snap) return
  const addr = readNetwork() === 'testnet' ? snap.test : snap.main
  localStorage.setItem(ACTIVE_ADDR_KEY, addr)
}

export function activeAddress(fallback?: string): string {
  syncActiveAddress()
  const stored = localStorage.getItem(ACTIVE_ADDR_KEY)
  if (stored) return stored
  return fallback ?? ''
}

export function loadNetworkBalance(): number {
  ensureMainSnapshot()
  if (readNetwork() === 'testnet') {
    return Number(localStorage.getItem(TEST_BAL_KEY) ?? '0') || 0
  }
  return Number(localStorage.getItem(MAIN_BAL_KEY) ?? '0') || 0
}
