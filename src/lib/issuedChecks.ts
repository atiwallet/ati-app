import { ASSETS, EXPIRY_TIERS, type CheckAsset, type ExpiryId } from './check'

const KEY = 'ui:checks'

export type IssuedCheck = {
  id: string
  amount: string
  asset: CheckAsset
  expiry: ExpiryId
  issuedAt: number
}

const ASSET_SET = new Set<string>(ASSETS)
const EXPIRY_SET = new Set<string>(EXPIRY_TIERS.map(t => t.id))

function isIssued(value: unknown): value is IssuedCheck {
  if (!value || typeof value !== 'object') return false
  const row = value as IssuedCheck
  return typeof row.id === 'string'
    && typeof row.amount === 'string'
    && row.amount.length > 0
    && ASSET_SET.has(row.asset)
    && EXPIRY_SET.has(row.expiry)
    && typeof row.issuedAt === 'number'
    && Number.isFinite(row.issuedAt)
}

export function loadIssuedChecks(): IssuedCheck[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isIssued)
  } catch {
    return []
  }
}

export function rememberIssuedCheck(row: IssuedCheck): IssuedCheck[] {
  const next = [row, ...loadIssuedChecks().filter(item => item.id !== row.id)]
  localStorage.setItem(KEY, JSON.stringify(next))
  return next
}
