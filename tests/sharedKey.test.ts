import { beforeEach, describe, expect, it } from 'vitest'
import {
  SHARED_KEY_COMBOS,
  SHARED_KEY_MAX_SIGNERS,
  canCommitSharedKey,
  isUnanimous,
  loadSharedKey,
  normalizePolicy,
  saveSharedKey,
  thresholdMet,
  type SharedKeyPolicy,
} from '../src/lib/sharedKey'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() { return this.data.size }
  clear() { this.data.clear() }
  getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null }
  key(index: number) { return [...this.data.keys()][index] ?? null }
  removeItem(key: string) { this.data.delete(key) }
  setItem(key: string, value: string) { this.data.set(key, value) }
}

function policy(n: number, m: number, roles: SharedKeyPolicy['signers'][number]['role'][]): SharedKeyPolicy {
  return {
    n,
    m,
    signers: roles.map((role, index) => ({ id: `s${index}`, role })),
  }
}

describe('shared key policy', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true })
  })

  it('offers only the six combinations and caps signers at 5', () => {
    expect(SHARED_KEY_MAX_SIGNERS).toBe(5)
    expect(SHARED_KEY_COMBOS.map(item => item.id)).toEqual(['2/2', '3/2', '4/3', '5/3', '5/4', '5/5'])
    expect(SHARED_KEY_COMBOS.every(item => item.n <= 5 && item.m <= item.n)).toBe(true)
  })

  it('treats 2/2 and 5/5 as unanimous', () => {
    expect(isUnanimous({ n: 2, m: 2 })).toBe(true)
    expect(isUnanimous({ n: 5, m: 5 })).toBe(true)
    expect(isUnanimous({ n: 3, m: 2 })).toBe(false)
  })

  it('accepts signers chosen from device, guardian, and ATI', () => {
    const next = normalizePolicy(policy(3, 2, ['device', 'guardian', 'ati']))
    expect(next?.signers.map(signer => signer.role)).toEqual(['device', 'guardian', 'ati'])
    expect(normalizePolicy(policy(3, 2, ['device', 'guardian']))).toBeNull()
    expect(normalizePolicy({ n: 6, m: 4, signers: [] })).toBeNull()
  })

  it('requires the current threshold before a saved policy can change', () => {
    const current = policy(3, 2, ['device', 'guardian', 'ati'])
    const next = policy(2, 2, ['device', 'ati'])
    expect(canCommitSharedKey(null, current, [])).toBe(true)
    expect(canCommitSharedKey(current, next, ['s0'])).toBe(false)
    expect(canCommitSharedKey(current, next, ['s0', 's2'])).toBe(true)
    expect(thresholdMet(current, ['s0', 's1'])).toBe(true)
  })

  it('round-trips a saved policy', () => {
    localStorage.setItem('ui:pro', '1')
    const saved = saveSharedKey(policy(5, 4, ['device', 'guardian', 'ati', 'device', 'guardian']))
    expect(loadSharedKey()).toEqual(saved)
  })

  it('keeps free shared-key sets on 2/2, 3/2, and 5/3 until subscribed', () => {
    expect(() => saveSharedKey(policy(2, 2, ['device', 'ati']))).not.toThrow()
    expect(() => saveSharedKey(policy(5, 3, ['device', 'guardian', 'ati', 'device', 'guardian']))).not.toThrow()
    expect(() => saveSharedKey(policy(4, 3, ['device', 'guardian', 'ati', 'device']))).toThrow(/subscription/)
  })
})
