export const ASSETS = ['USDT', 'ETH', 'BTC'] as const

export type CheckAsset = (typeof ASSETS)[number]

/** Same figures the wallet surfaces show today. */
export const AVAILABLE: Record<CheckAsset, number> = {
  USDT: 0,
  ETH: 0,
  BTC: 0,
}

/** Demo USDT price per 1 unit. USDT is exact; ETH/BTC match the fiat table's fixed-rate approach. */
const USDT_PER_UNIT: Record<CheckAsset, number> = {
  USDT: 1,
  ETH: 3500,
  BTC: 95000,
}

const FREE_CAP_U = 100

export function amountValue(raw: string): number {
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

export function pushKey(raw: string, key: string): string {
  if (key === 'del') {
    if (raw.length <= 1) return '0'
    const next = raw.slice(0, -1)
    return next === '' ? '0' : next
  }
  if (key === '.') {
    if (raw.includes('.')) return raw
    return `${raw}.`
  }
  if (!/^[0-9]$/.test(key)) return raw
  const digits = raw.replace('.', '')
  if (raw !== '0' && digits.length >= 12) return raw
  const dot = raw.indexOf('.')
  if (dot !== -1 && raw.length - dot - 1 >= 8) return raw
  if (raw === '0') return key
  return raw + key
}

export function canAdvance(raw: string, available: number): boolean {
  const n = amountValue(raw)
  return n > 0 && n <= available
}

export function exceedsFreeCap(raw: string, asset: CheckAsset, subscribed: boolean): boolean {
  if (subscribed) return false
  return amountValue(raw) * USDT_PER_UNIT[asset] > FREE_CAP_U
}

export const EXPIRY_TIERS = [
  { id: '24h', nameKey: 'expiry24h', briefKey: 'expiry24hBrief', pro: false },
  { id: '7d', nameKey: 'expiry7d', briefKey: 'expiry7dBrief', pro: true },
  { id: '30d', nameKey: 'expiry30d', briefKey: 'expiry30dBrief', pro: true },
] as const

export type ExpiryId = (typeof EXPIRY_TIERS)[number]['id']

export const EXPIRY_MS: Record<ExpiryId, number> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
}

export function formatRemain(ms: number): string {
  const left = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(left / 86400)
  const hours = Math.floor((left % 86400) / 3600)
  const mins = Math.floor((left % 3600) / 60)
  const secs = left % 60
  const clock = [hours, mins, secs].map(n => String(n).padStart(2, '0')).join(':')
  return days > 0 ? `${days}d ${clock}` : clock
}

export function canSelectExpiry(pro: boolean, subscribed: boolean): boolean {
  return !pro || subscribed
}

export const CLAIM_METHODS = ['link', 'scan'] as const

export type ClaimMethod = (typeof CLAIM_METHODS)[number]

export const NOTE_MAX = 30

export function clipNote(value: string): string {
  return [...value].slice(0, NOTE_MAX).join('')
}

export function placeholderClaim(token: string): string {
  return `placeholder://tr-check/${token}`
}

export function claimLabel(method: ClaimMethod): 'exclusiveLink' | 'scanInPerson' {
  return method === 'link' ? 'exclusiveLink' : 'scanInPerson'
}

/** No chain fee oracle in the app. Display-only placeholder in the required estimate shape. */
export const NETWORK_FEE_LABEL = '~0.21 USDT'

/** No business fee schedule was specified. Placeholder, not a quoted tariff. */
export const PAYABLE_FEE_LABEL = '0 USDT'
