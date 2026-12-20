export const MAX_UINT256 = (1n << 256n) - 1n
export const MAX_UINT256_HEX = '0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'

export type TokenApproval = {
  id: string
  token: string
  spender: string
  amount: string
  txHash?: string
}

const STORE_KEY = 'ati:token-approvals'

export function parseApprovalAmount(value: string | bigint | number): bigint | null {
  try {
    if (typeof value === 'bigint') return value
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || value < 0) return null
      return BigInt(Math.trunc(value))
    }
    const trimmed = value.trim()
    if (!trimmed) return null
    if (/^0x[0-9a-fA-F]+$/.test(trimmed)) return BigInt(trimmed)
    if (/^\d+$/.test(trimmed)) return BigInt(trimmed)
    return null
  } catch {
    return null
  }
}

export function isUnlimitedApproval(value: string | bigint | number) {
  const amount = parseApprovalAmount(value)
  if (amount == null) {
    const normalized = String(value).trim().toLowerCase()
    return normalized === MAX_UINT256_HEX || normalized === MAX_UINT256.toString(10)
  }
  return amount === MAX_UINT256
}

function readAll(): TokenApproval[] {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as TokenApproval[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter(item => item && typeof item.id === 'string')
  } catch {
    return []
  }
}

function writeAll(entries: TokenApproval[]) {
  localStorage.setItem(STORE_KEY, JSON.stringify(entries))
}

export function listApprovals(): TokenApproval[] {
  return readAll()
}

export function getApproval(id: string) {
  return readAll().find(item => item.id === id) ?? null
}

export function saveApproval(entry: TokenApproval) {
  const entries = readAll().filter(item => item.id !== entry.id)
  writeAll([...entries, entry])
  return entry
}

export function revokeApproval(id: string) {
  const current = getApproval(id)
  writeAll(readAll().filter(item => item.id !== id))
  return current
}

export function ensureDemoApprovals() {
  const existing = readAll()
  if (existing.length > 0) return existing
  const seeded: TokenApproval[] = [
    {
      id: 'demo-usdt-unlimited',
      token: 'USDT',
      spender: '0x1111111254EEB25477B68fb85Ed929f73A960582',
      amount: MAX_UINT256.toString(10),
      txHash: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    },
    {
      id: 'demo-usdc-limited',
      token: 'USDC',
      spender: '0x2222222222222222222222222222222222222222',
      amount: '1000000000',
      txHash: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    },
  ]
  writeAll(seeded)
  return seeded
}
