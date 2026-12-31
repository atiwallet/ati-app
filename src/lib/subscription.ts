import { loadPro } from './ui'
import { comboId, type SharedKeyPolicy } from './sharedKey'

export const FREE_DAILY_USDT = 500
export const FREE_CLONE_LIMIT = 3
export const FREE_WHITELIST_LIMIT = 3

/** Free tier keeps the smaller shared-key sets. The settings page labels these 2/2, 3/2, and 5/3. */
export const FREE_SHARED_KEY_COMBOS = ['2/2', '3/2', '5/3'] as const

/** Local subscription flag written only after a RevenueCat customer-info callback. */
export function isSubscribed() {
  return loadPro()
}

export function cloneLimitReached(count: number) {
  return !isSubscribed() && count >= FREE_CLONE_LIMIT
}

export function whitelistLimitReached(count: number) {
  return !isSubscribed() && count >= FREE_WHITELIST_LIMIT
}

export function sharedKeyComboAllowed(id: string) {
  if (isSubscribed()) return true
  return (FREE_SHARED_KEY_COMBOS as readonly string[]).includes(id)
}

export function sharedKeyPolicyAllowed(policy: Pick<SharedKeyPolicy, 'n' | 'm'>) {
  return sharedKeyComboAllowed(comboId(policy))
}
