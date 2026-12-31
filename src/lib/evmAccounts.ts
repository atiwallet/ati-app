import type { Account } from 'viem'
import { mnemonicToAccount } from 'viem/accounts'
import { activeAddress, loadNetwork } from './chain'
import { deriveTestnetAddress } from './chainTestnet'
import { setAccount } from './lock'
import { getActiveVaultKind } from './session'
import { getMnemonicSession, setMnemonicSession } from './walletSession'
import { cloneLimitReached } from './subscription'

export const MAX_EVM_ACCOUNTS = 99

const SLOTS_KEY = 'wallet:evm-slot-indices'
const ACTIVE_KEY = 'wallet:evm-active-index'
const LABEL_PREFIX = 'wallet:evm-label-'

function normalizePassphrase(passphrase: string) {
  return passphrase.trim()
}

export function deriveEvmAccount(mnemonic: string, passphrase: string, addressIndex: number): Account {
  const pp = normalizePassphrase(passphrase)
  return pp
    ? mnemonicToAccount(mnemonic, { accountIndex: 0, addressIndex, passphrase: pp })
    : mnemonicToAccount(mnemonic, { accountIndex: 0, addressIndex })
}

export function readEvmSlotIndices(): number[] {
  try {
    const raw = localStorage.getItem(SLOTS_KEY)
    if (!raw) return [0]
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return [0]
    const indices = [...new Set(parsed.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < MAX_EVM_ACCOUNTS))]
      .sort((a, b) => a - b)
    return indices.length ? indices : [0]
  } catch {
    return [0]
  }
}

function writeSlots(indices: number[]) {
  const unique = [...new Set(indices.filter(i => i >= 0 && i < MAX_EVM_ACCOUNTS))].sort((a, b) => a - b)
  localStorage.setItem(SLOTS_KEY, JSON.stringify(unique.length ? unique : [0]))
}

export function readActiveEvmIndex(): number {
  const n = Number(localStorage.getItem(ACTIVE_KEY) ?? '0')
  if (!Number.isInteger(n) || n < 0 || n >= MAX_EVM_ACCOUNTS) return 0
  return n
}

export function accountDisplayName(index: number): string {
  const custom = localStorage.getItem(`${LABEL_PREFIX}${index}`)
  if (custom?.trim()) return custom.trim()
  return `Ati ${index + 1}`
}

export function renameEvmAccount(index: number, label: string) {
  const trimmed = label.trim()
  if (!trimmed) {
    localStorage.removeItem(`${LABEL_PREFIX}${index}`)
    return
  }
  localStorage.setItem(`${LABEL_PREFIX}${index}`, trimmed.slice(0, 32))
}

export function syncChainAddresses(mainnetAddress: `0x${string}`) {
  localStorage.setItem('chain:mainnet:addr', mainnetAddress)
  localStorage.setItem('chain:testnet:addr', deriveTestnetAddress(mainnetAddress))
  const network = loadNetwork()
  localStorage.setItem('chain:address', network === 'testnet' ? deriveTestnetAddress(mainnetAddress) : mainnetAddress)
}

export function ensureDefaultEvmSlot() {
  const slots = readEvmSlotIndices()
  if (!slots.includes(0)) writeSlots([0, ...slots])
  if (localStorage.getItem(ACTIVE_KEY) == null) localStorage.setItem(ACTIVE_KEY, '0')
}

/** New mnemonic wallet is always sealed at address index 0; clear stale account-switch state. */
export function resetEvmWalletState() {
  writeSlots([0])
  localStorage.setItem(ACTIVE_KEY, '0')
}

/** Apply derived account for index; updates lock session, chain cache, mnemonic session. */
export function switchEvmAccount(index: number): Account | null {
  const session = getMnemonicSession()
  if (!session) return null
  const slots = readEvmSlotIndices()
  if (!slots.includes(index)) return null

  const account = deriveEvmAccount(session.mnemonic, session.passphrase, index)
  localStorage.setItem(ACTIVE_KEY, String(index))
  syncChainAddresses(account.address)
  setAccount(account, getActiveVaultKind())
  setMnemonicSession({
    mnemonic: session.mnemonic,
    passphrase: session.passphrase,
    accountIndex: index,
  })
  return account
}

export function addEvmAccount(): { index: number; account: Account } | null {
  const session = getMnemonicSession()
  if (!session) return null
  const slots = readEvmSlotIndices()
  if (slots.length >= MAX_EVM_ACCOUNTS || cloneLimitReached(slots.length)) return null
  let next = 0
  while (slots.includes(next) && next < MAX_EVM_ACCOUNTS) next += 1
  if (next >= MAX_EVM_ACCOUNTS) return null
  writeSlots([...slots, next])
  const account = switchEvmAccount(next)
  return account ? { index: next, account } : null
}

/** Reserve the next unused address index for a one-time receive address. Active account stays put. */
export function reserveEvmReceiveAddress(): `0x${string}` | null {
  const session = getMnemonicSession()
  if (!session) return null
  const slots = readEvmSlotIndices()
  if (slots.length >= MAX_EVM_ACCOUNTS || cloneLimitReached(slots.length)) return null
  let next = 0
  while (slots.includes(next) && next < MAX_EVM_ACCOUNTS) next += 1
  if (next >= MAX_EVM_ACCOUNTS) return null
  writeSlots([...slots, next])
  return deriveEvmAccount(session.mnemonic, session.passphrase, next).address
}

export function canUseEvmAccounts(): boolean {
  return getMnemonicSession() != null
}

export function activeAddressForPolling(fallback: string): string {
  return activeAddress(fallback)
}