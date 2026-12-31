import { deviceId } from './device'
import { pinnedApiFetch } from './nativeNetwork'
import { FREE_DAILY_USDT, isSubscribed } from './subscription'

const QUOTA_KEY = 'ui:send-quota'
const QUOTA_URL = 'https://api.atiwallet.app/v1/quota'

type QuotaState = {
  day: string
  used: number
}

export function utcDay(now = new Date()) {
  return now.toISOString().slice(0, 10)
}

function readState(now = new Date()): QuotaState {
  const day = utcDay(now)
  try {
    const raw = localStorage.getItem(QUOTA_KEY)
    if (!raw) return { day, used: 0 }
    const parsed = JSON.parse(raw) as QuotaState
    if (parsed?.day !== day || !Number.isFinite(parsed.used) || parsed.used < 0) return { day, used: 0 }
    return { day, used: parsed.used }
  } catch {
    return { day, used: 0 }
  }
}

function writeState(state: QuotaState) {
  localStorage.setItem(QUOTA_KEY, JSON.stringify(state))
}

export function localQuotaUsed(now = new Date()) {
  return readState(now).used
}

export function localQuotaRemaining(now = new Date()) {
  if (isSubscribed()) return Number.POSITIVE_INFINITY
  return Math.max(0, FREE_DAILY_USDT - localQuotaUsed(now))
}

export function localQuotaExceeded(amountUsdt: number, now = new Date()) {
  if (isSubscribed()) return false
  if (!Number.isFinite(amountUsdt) || amountUsdt <= 0) return false
  return localQuotaUsed(now) + amountUsdt > FREE_DAILY_USDT + 1e-9
}

export function recordLocalQuota(amountUsdt: number, now = new Date()) {
  if (isSubscribed() || !Number.isFinite(amountUsdt) || amountUsdt <= 0) return localQuotaUsed(now)
  const state = readState(now)
  const next = { day: state.day, used: Math.round((state.used + amountUsdt) * 1e6) / 1e6 }
  writeState(next)
  return next.used
}

const STABLE = new Set(['USDT', 'USDC', 'DAI', 'BUSD', 'USD'])

async function readUsd(urls: string[]) {
  for (const url of urls) {
    try {
      const response = await fetch(url)
      if (!response.ok) continue
      const body = await response.json() as {
        data?: { amount?: string }
        ethereum?: { usd?: number }
        bitcoin?: { usd?: number }
        solana?: { usd?: number }
        tether?: { usd?: number }
      }
      const price = Number(
        body.data?.amount
        ?? body.ethereum?.usd
        ?? body.bitcoin?.usd
        ?? body.solana?.usd
        ?? body.tether?.usd,
      )
      if (Number.isFinite(price) && price > 0) return price
    } catch {
      // Try the next public price source.
    }
  }
  return null
}

/** Convert a send amount into USDT. Stablecoins count at face value. */
export async function amountToUsdt(symbol: string, amount: number): Promise<number | null> {
  if (!Number.isFinite(amount) || amount <= 0) return null
  const upper = symbol.trim().toUpperCase()
  if (STABLE.has(upper)) return amount
  if (upper === 'ETH' || upper === 'WETH') {
    const price = await readUsd([
      'https://api.coinbase.com/v2/prices/ETH-USD/spot',
      'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd',
    ])
    return price == null ? null : amount * price
  }
  if (upper === 'BTC') {
    const price = await readUsd([
      'https://api.coinbase.com/v2/prices/BTC-USD/spot',
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
    ])
    return price == null ? null : amount * price
  }
  if (upper === 'SOL') {
    const price = await readUsd([
      'https://api.coinbase.com/v2/prices/SOL-USD/spot',
      'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd',
    ])
    return price == null ? null : amount * price
  }
  if (upper === 'BNB') {
    const price = await readUsd([
      'https://api.coinbase.com/v2/prices/BNB-USD/spot',
      'https://api.coingecko.com/api/v3/simple/price?ids=binancecoin&vs_currencies=usd',
    ])
    return price == null ? null : amount * price
  }
  return null
}

type QuotaResponse = {
  ok?: boolean
  used?: number
  limit?: number
  day?: string
}

async function postQuota(action: 'reserve' | 'release', amountUsdt: number) {
  const response = await pinnedApiFetch(QUOTA_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      subject: deviceId(),
      amount: amountUsdt,
      action,
    }),
  })
  const body = await response.json().catch(() => ({})) as QuotaResponse
  return { response, body }
}

export async function reserveSendQuota(amountUsdt: number): Promise<'ok' | 'exceeded' | 'failed'> {
  if (isSubscribed()) return 'ok'
  if (localQuotaExceeded(amountUsdt)) return 'exceeded'
  try {
    const { response, body } = await postQuota('reserve', amountUsdt)
    if (response.status === 409 || body.ok === false) return 'exceeded'
    if (!response.ok || body.ok !== true) return 'failed'
    return 'ok'
  } catch {
    return 'failed'
  }
}

export async function releaseSendQuota(amountUsdt: number) {
  if (isSubscribed()) return
  try {
    await postQuota('release', amountUsdt)
  } catch {
    // Local count is only increased after a successful send.
  }
}

export function commitLocalQuota(amountUsdt: number) {
  recordLocalQuota(amountUsdt)
}
