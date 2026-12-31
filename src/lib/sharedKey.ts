import { loadPro } from './ui'

export const SHARED_KEY_STORAGE = 'wallet:shared-key'
export const SHARED_KEY_MAX_SIGNERS = 5

export const SHARED_KEY_ROLES = ['device', 'guardian', 'ati'] as const
export type SharedKeyRole = (typeof SHARED_KEY_ROLES)[number]

export type SharedKeyCombo = {
  id: string
  n: number
  m: number
}

/** n/m pairs the settings page offers. n is capped at 5. */
export const SHARED_KEY_COMBOS: readonly SharedKeyCombo[] = [
  { id: '2/2', n: 2, m: 2 },
  { id: '3/2', n: 3, m: 2 },
  { id: '4/3', n: 4, m: 3 },
  { id: '5/3', n: 5, m: 3 },
  { id: '5/4', n: 5, m: 4 },
  { id: '5/5', n: 5, m: 5 },
]

export type SharedKeySigner = {
  id: string
  role: SharedKeyRole
}

export type SharedKeyPolicy = {
  n: number
  m: number
  signers: SharedKeySigner[]
}

export function comboById(id: string): SharedKeyCombo | null {
  return SHARED_KEY_COMBOS.find(combo => combo.id === id) ?? null
}

export function comboId(policy: Pick<SharedKeyPolicy, 'n' | 'm'>): string {
  return `${policy.n}/${policy.m}`
}

export function isUnanimous(policy: Pick<SharedKeyPolicy, 'n' | 'm'>): boolean {
  return policy.n === policy.m
}

export function isSharedKeyRole(value: unknown): value is SharedKeyRole {
  return value === 'device' || value === 'guardian' || value === 'ati'
}

export function normalizePolicy(input: unknown): SharedKeyPolicy | null {
  if (!input || typeof input !== 'object') return null
  const raw = input as { n?: unknown; m?: unknown; signers?: unknown }
  const combo = SHARED_KEY_COMBOS.find(item => item.n === raw.n && item.m === raw.m)
  if (!combo || !Array.isArray(raw.signers) || raw.signers.length !== combo.n) return null
  if (combo.n > SHARED_KEY_MAX_SIGNERS) return null
  const signers: SharedKeySigner[] = []
  const seen = new Set<string>()
  for (const item of raw.signers) {
    if (!item || typeof item !== 'object') return null
    const signer = item as { id?: unknown; role?: unknown }
    if (typeof signer.id !== 'string' || !signer.id || seen.has(signer.id) || !isSharedKeyRole(signer.role)) {
      return null
    }
    seen.add(signer.id)
    signers.push({ id: signer.id, role: signer.role })
  }
  return { n: combo.n, m: combo.m, signers }
}

export function policiesEqual(a: SharedKeyPolicy | null, b: SharedKeyPolicy | null): boolean {
  if (!a || !b) return a === b
  if (a.n !== b.n || a.m !== b.m || a.signers.length !== b.signers.length) return false
  return a.signers.every((signer, index) => signer.id === b.signers[index]?.id && signer.role === b.signers[index]?.role)
}

export function approvedCount(policy: SharedKeyPolicy, approvedIds: readonly string[]): number {
  const allowed = new Set(policy.signers.map(signer => signer.id))
  return new Set(approvedIds.filter(id => allowed.has(id))).size
}

export function thresholdMet(policy: SharedKeyPolicy, approvedIds: readonly string[]): boolean {
  return approvedCount(policy, approvedIds) >= policy.m
}

export function loadSharedKey(): SharedKeyPolicy | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(SHARED_KEY_STORAGE)
    if (!raw) return null
    return normalizePolicy(JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

export function saveSharedKey(policy: SharedKeyPolicy): SharedKeyPolicy {
  const normalized = normalizePolicy(policy)
  if (!normalized) throw new Error('invalid shared-key policy')
  const current = loadSharedKey()
  const keepingCurrent = current != null && policiesEqual(current, normalized)
  if (!keepingCurrent && !loadPro()) {
    const id = comboId(normalized)
    if (id !== '2/2' && id !== '3/2' && id !== '5/3') throw new Error('shared-key subscription required')
  }
  localStorage.setItem(SHARED_KEY_STORAGE, JSON.stringify(normalized))
  return normalized
}

/** First save has no current threshold. Later edits must meet the saved m-of-n. */
export function canCommitSharedKey(
  current: SharedKeyPolicy | null,
  next: SharedKeyPolicy,
  approvedIds: readonly string[],
): boolean {
  if (!normalizePolicy(next)) return false
  if (!current) return true
  if (policiesEqual(current, next)) return true
  return thresholdMet(current, approvedIds)
}

export function makeSignerId(): string {
  return `sk_${Math.random().toString(36).slice(2, 10)}`
}
