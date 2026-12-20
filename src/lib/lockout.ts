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

export function lockoutMessage(scope: LockScope, now = Date.now()) {
  const remain = lockoutRemainingMs(scope, now)
  if (remain > 0) {
    const total = Math.ceil(remain / 1000)
    const min = Math.floor(total / 60)
    const sec = total % 60
    return `尝试次数过多，请 ${min}:${String(sec).padStart(2, '0')} 后再试`
  }
  const fails = failedAttempts(scope)
  if (fails >= 5 && fails < 10) {
    return `密码错误，还可尝试 ${10 - fails} 次`
  }
  if (fails > 0) return '密码错误'
  return ''
}

function cooldownMs(fails: number) {
  if (fails >= 12) return 30 * 60 * 1000
  if (fails >= 11) return 15 * 60 * 1000
  if (fails >= 10) return 5 * 60 * 1000
  return 0
}

export function recordUnlockFailure(scope: LockScope, now = Date.now()) {
  const state = read(scope)
  if (state.until > now) return state
  const fails = state.fails + 1
  const next = { fails, until: cooldownMs(fails) ? now + cooldownMs(fails) : 0 }
  write(scope, next)
  return next
}

export function recordUnlockSuccess(scope: LockScope) {
  write(scope, { fails: 0, until: 0 })
}
