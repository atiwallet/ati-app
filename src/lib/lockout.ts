export type LockScope = 'main' | 'safe'

type LockState = {
  fails: number
  until: number
}

const keyFor = (scope: LockScope) => `vault:${scope}:lockout`

function read(scope: LockScope): LockState {
  try {
    const raw = localStorage.getItem(keyFor(scope))
    if (!raw) return { fails: 0, until: 0 }
    const parsed = JSON.parse(raw) as LockState
    return {
      fails: Number(parsed.fails) || 0,
      until: Number(parsed.until) || 0,
    }
  } catch {
    return { fails: 0, until: 0 }
  }
}

function write(scope: LockScope, state: LockState) {
  localStorage.setItem(keyFor(scope), JSON.stringify(state))
}

export function lockoutRemainingMs(scope: LockScope, now = Date.now()) {
  const state = read(scope)
  return Math.max(0, state.until - now)
}

export function isLockedOut(scope: LockScope, now = Date.now()) {
  return lockoutRemainingMs(scope, now) > 0
}

export function failedAttempts(scope: LockScope) {
  return read(scope).fails
}

export function lockoutMessage(
  scope: LockScope,
  now = Date.now(),
  t?: (key: 'tooManyAttempts' | 'wrongPasswordRetry' | 'wrongPassword', vars?: Record<string, string | number>) => string,
) {
  const remain = lockoutRemainingMs(scope, now)
  if (remain > 0) {
    const total = Math.ceil(remain / 1000)
    const min = Math.floor(total / 60)
    const sec = total % 60
    const time = `${min}:${String(sec).padStart(2, '0')}`
    return t ? t('tooManyAttempts', { time }) : `Too many attempts. Try again in ${time}`
  }
  const fails = failedAttempts(scope)
  const limit = retryLimit(scope)
  const warnFrom = scope === 'safe' ? 1 : 5
  if (fails >= warnFrom && fails < limit) {
    return t ? t('wrongPasswordRetry', { n: limit - fails }) : `Wrong password. ${limit - fails} attempts left`
  }
  if (fails > 0) return t ? t('wrongPassword') : 'Wrong password'
  return ''
}

function cooldownMs(scope: LockScope, fails: number) {
  if (scope === 'safe') {
    if (fails >= 5) return 5 * 60 * 1000
    return 0
  }
  if (fails >= 12) return 30 * 60 * 1000
  if (fails >= 11) return 15 * 60 * 1000
  if (fails >= 10) return 5 * 60 * 1000
  return 0
}

function retryLimit(scope: LockScope) {
  return scope === 'safe' ? 5 : 10
}

export function recordUnlockFailure(scope: LockScope, now = Date.now()) {
  const state = read(scope)
  if (state.until > now) return state
  const fails = state.fails + 1
  const wait = cooldownMs(scope, fails)
  const next = { fails, until: wait ? now + wait : 0 }
  write(scope, next)
  return next
}

export function recordUnlockSuccess(scope: LockScope) {
  write(scope, { fails: 0, until: 0 })
}
