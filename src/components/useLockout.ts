import { useEffect, useState } from 'react'
import { isLockedOut, lockoutMessage, lockoutRemainingMs, type LockScope } from '../lib/lockout'

export function useLockout(scope: LockScope) {
  const [now, setNow] = useState(() => Date.now())
  const locked = isLockedOut(scope, now)
  const remaining = lockoutRemainingMs(scope, now)
  const message = lockoutMessage(scope, now)

  useEffect(() => {
    if (!locked) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [locked, scope])

  return {
    locked,
    remaining,
    message,
    refresh: () => setNow(Date.now()),
  }
}
