import { beforeEach, describe, expect, it } from 'vitest'
import {
  applyCustomerInfo,
  shamirPurchaseVerified,
  subscriptionActive,
} from '../src/lib/purchases'
import { loadPro, loadShamirPurchased, saveShamirPurchased, shardFlowUnlocked } from '../src/lib/ui'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() { return this.data.size }
  clear() { this.data.clear() }
  getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null }
  key(index: number) { return [...this.data.keys()][index] ?? null }
  removeItem(key: string) { this.data.delete(key) }
  setItem(key: string, value: string) { this.data.set(key, value) }
}

describe('RevenueCat local purchase state', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true })
  })

  it('writes subscription state only from verified customer info', () => {
    expect(subscriptionActive({ activeSubscriptions: ['pro_monthly'] })).toBe(true)
    expect(subscriptionActive({ activeSubscriptions: ['pro_yearly:annual'] })).toBe(true)
    expect(subscriptionActive({ entitlements: { active: { pro: { productIdentifier: 'pro_yearly' } } } })).toBe(true)
    expect(subscriptionActive({ activeSubscriptions: [] })).toBe(false)

    applyCustomerInfo({ activeSubscriptions: ['pro_yearly'] })
    expect(loadPro()).toBe(true)
    applyCustomerInfo({ activeSubscriptions: [] })
    expect(loadPro()).toBe(false)
  })

  it('writes the consumable shard purchase after RevenueCat confirms shamir_once', () => {
    expect(shamirPurchaseVerified({ nonSubscriptionTransactions: [{ productIdentifier: 'shamir_once' }] })).toBe(true)
    applyCustomerInfo({
      activeSubscriptions: [],
      nonSubscriptionTransactions: [{ productIdentifier: 'shamir_once' }],
    })
    expect(loadShamirPurchased()).toBe(true)
    expect(shardFlowUnlocked()).toBe(true)
    expect(loadPro()).toBe(false)
  })

  it('does not unlock shards from an unrelated purchase', () => {
    applyCustomerInfo({
      activeSubscriptions: [],
      nonSubscriptionTransactions: [{ productIdentifier: 'other_once' }],
      allPurchasedProductIdentifiers: ['other_once'],
    })
    expect(loadShamirPurchased()).toBe(false)
    expect(shardFlowUnlocked()).toBe(false)
  })

  it('keeps a previously verified shard purchase when customer info omits it', () => {
    saveShamirPurchased(true)
    applyCustomerInfo({ activeSubscriptions: [] })
    expect(loadShamirPurchased()).toBe(true)
    expect(shardFlowUnlocked()).toBe(true)
  })
})
