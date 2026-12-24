import { deriveTestnetAddress } from './chainTestnet'
import { getActiveVaultKind } from './session'
import { load } from './store'
import { vaultIsWatch, type Vault } from './vault'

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

function ensureMainSnapshot() {
  const kind = getActiveVaultKind() === 'decoy' ? 'decoy' : 'main'
  const vault = load(kind) as Vault | null
  if (vaultIsWatch(vault) && vault) {
    if (vault.watchKind === 'evm' && vault.watchAddress) {
      const watched = vault.watchAddress as `0x${string}`
      localStorage.setItem(MAIN_ADDR_KEY, watched)
      localStorage.setItem(TEST_ADDR_KEY, watched)
      if (localStorage.getItem(MAIN_BAL_KEY) == null) localStorage.setItem(MAIN_BAL_KEY, '0')
      if (localStorage.getItem(TEST_BAL_KEY) == null) localStorage.setItem(TEST_BAL_KEY, '0')
      return { main: watched, test: watched }
    }
    const zero = '0x0000000000000000000000000000000000000000' as `0x${string}`
    localStorage.setItem(MAIN_ADDR_KEY, zero)
    localStorage.setItem(TEST_ADDR_KEY, zero)
    return { main: zero, test: zero }
  }

  const vaultMain = vaultMainAddress()
  if (!vaultMain) return null

  let main = localStorage.getItem(MAIN_ADDR_KEY) as `0x${string}` | null
  if (!main) {
    main = vaultMain
    localStorage.setItem(MAIN_ADDR_KEY, main)
  }

  if (localStorage.getItem(MAIN_BAL_KEY) == null) {
    localStorage.setItem(MAIN_BAL_KEY, '0')
  }

  let test = localStorage.getItem(TEST_ADDR_KEY) as `0x${string}` | null
  if (!test) {
    test = deriveTestnetAddress(main)
    localStorage.setItem(TEST_ADDR_KEY, test)
  }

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
