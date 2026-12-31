import { beforeEach, describe, expect, it } from 'vitest'
import { addAddressBookEntry, listAddressBook } from '../src/lib/addressBook'
import { addWhitelistAddress, loadWhitelist } from '../src/lib/vaultWhitelist'
import { localQuotaExceeded, localQuotaUsed, recordLocalQuota, utcDay } from '../src/lib/sendQuota'
import { cloneLimitReached, sharedKeyComboAllowed, whitelistLimitReached } from '../src/lib/subscription'
import { applyQuota, utcDay as serverUtcDay } from '../api/quota.js'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() { return this.data.size }
  clear() { this.data.clear() }
  getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null }
  key(index: number) { return [...this.data.keys()][index] ?? null }
  removeItem(key: string) { this.data.delete(key) }
  setItem(key: string, value: string) { this.data.set(key, value) }
}

describe('subscription limits', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true })
  })

  it('caps clones, whitelist entries, and shared-key sets until subscribed', () => {
    expect(cloneLimitReached(3)).toBe(true)
    expect(whitelistLimitReached(3)).toBe(true)
    expect(sharedKeyComboAllowed('2/2')).toBe(true)
    expect(sharedKeyComboAllowed('3/2')).toBe(true)
    expect(sharedKeyComboAllowed('5/3')).toBe(true)
    expect(sharedKeyComboAllowed('4/3')).toBe(false)
    expect(sharedKeyComboAllowed('5/5')).toBe(false)

    addWhitelistAddress('0x1')
    addWhitelistAddress('0x2')
    addWhitelistAddress('0x3')
    addWhitelistAddress('0x4')
    expect(loadWhitelist()).toHaveLength(3)

    addAddressBookEntry('a', '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')
    addAddressBookEntry('b', '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb')
    addAddressBookEntry('c', '0xcccccccccccccccccccccccccccccccccccccccc')
    expect(() => addAddressBookEntry('d', '0xdddddddddddddddddddddddddddddddddddddddd')).toThrow(/limit/)
    expect(listAddressBook()).toHaveLength(3)

    localStorage.setItem('ui:pro', '1')
    expect(cloneLimitReached(3)).toBe(false)
    expect(sharedKeyComboAllowed('5/5')).toBe(true)
    addWhitelistAddress('0x4')
    expect(loadWhitelist()).toHaveLength(4)
  })

  it('counts the free daily send total and resets on the next UTC day', () => {
    const morning = new Date('2027-01-01T23:30:00.000Z')
    recordLocalQuota(200, morning)
    recordLocalQuota(300, morning)
    expect(localQuotaUsed(morning)).toBe(500)
    expect(localQuotaExceeded(0.01, morning)).toBe(true)
    const nextDay = new Date('2027-01-02T00:00:00.000Z')
    expect(utcDay(nextDay)).toBe('2027-01-02')
    expect(localQuotaUsed(nextDay)).toBe(0)
    expect(localQuotaExceeded(500, nextDay)).toBe(false)
  })

  it('lets the server reject a free send past 500 USDT and release a failed reserve', () => {
    expect(serverUtcDay(new Date('2027-01-01T00:00:00.000Z'))).toBe('2027-01-01')
    expect(applyQuota(400, 100, 'reserve')).toEqual({ ok: true, used: 500 })
    expect(applyQuota(500, 1, 'reserve')).toEqual({ ok: false, used: 500 })
    expect(applyQuota(500, 100, 'release')).toEqual({ ok: true, used: 400 })
  })
})
