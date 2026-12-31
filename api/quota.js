export const FREE_DAILY_USDT = 500

export function utcDay(now = new Date()) {
  return now.toISOString().slice(0, 10)
}

export function normalizeAmount(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return null
  return Math.round(amount * 1e6) / 1e6
}

export function normalizeSubject(value) {
  if (typeof value !== 'string') return null
  const subject = value.trim()
  if (subject.length < 8 || subject.length > 80) return null
  if (!/^[A-Za-z0-9._:-]+$/.test(subject)) return null
  return subject
}

export function applyQuota(used, amount, action) {
  const current = Number.isFinite(used) && used > 0 ? used : 0
  if (action === 'release') {
    return { ok: true, used: Math.max(0, Math.round((current - amount) * 1e6) / 1e6) }
  }
  const next = Math.round((current + amount) * 1e6) / 1e6
  if (next > FREE_DAILY_USDT + 1e-9) return { ok: false, used: current }
  return { ok: true, used: next }
}
