import { beforeEach, describe, expect, it } from 'vitest'
import { ARMOR_ITEMS, ARMOR_SCORE_CAP, armorGroup, armorItemDone, armorRawScore, armorScore } from '../src/lib/armorScore'
import {
  saveChosenRoute,
  saveCurtain,
  saveFreshReceive,
  saveHideNumbers,
  saveNoAnalytics,
  saveTimeLock,
} from '../src/lib/armorSettings'
import { markVaultFaceDone } from '../src/lib/vaultFace'
import { saveShardFlags } from '../src/lib/vaultShards'
import { saveWhitelist } from '../src/lib/vaultWhitelist'
import { bindChannel } from '../src/lib/vaultChannels'
import { saveSharedKey } from '../src/lib/sharedKey'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() { return this.data.size }
  clear() { this.data.clear() }
  getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null }
  key(index: number) { return [...this.data.keys()][index] ?? null }
  removeItem(key: string) { this.data.delete(key) }
  setItem(key: string, value: string) { this.data.set(key, value) }
}

describe('armor score', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true })
  })

  it('keeps available actions and enabled protections in two groups', () => {
    expect(armorGroup('available').map(item => item.id)).toEqual(['fresh-address', 'chosen-route', 'dark-line'])
    expect(armorGroup('enabled').map(item => item.id)).toEqual([
      'face',
      'hide-numbers',
      'curtain',
      'whitelist',
      'decoy',
      'shared-key',
      'time-lock',
      'shards',
      'keys-on-device',
      'no-account',
      'no-analytics',
    ])
  })

  it('lists the requested items and points', () => {
    expect(ARMOR_ITEMS.map(item => [item.id, item.points])).toEqual([
      ['fresh-address', 5],
      ['chosen-route', 5],
      ['dark-line', 6],
      ['face', 8],
      ['hide-numbers', 3],
      ['curtain', 5],
      ['whitelist', 4],
      ['decoy', 8],
      ['shared-key', 14],
      ['time-lock', 10],
      ['shards', 10],
      ['keys-on-device', 12],
      ['no-account', 10],
      ['no-analytics', 5],
    ])
  })

  it('starts with keys on device and no account', () => {
    expect(armorItemDone('keys-on-device')).toBe(true)
    expect(armorItemDone('no-account')).toBe(true)
    expect(armorItemDone('no-analytics')).toBe(false)
    expect(armorScore()).toBe(22)
  })

  it('adds enabled protections and caps the score at 100', () => {
    saveFreshReceive(true)
    saveChosenRoute('ethereum')
    bindChannel('device')
    markVaultFaceDone()
    saveHideNumbers(true)
    saveCurtain(true)
    saveWhitelist(['0x1111111111111111111111111111111111111111'])
    saveSharedKey({
      n: 2,
      m: 2,
      signers: [
        { id: 'a', role: 'device' },
        { id: 'b', role: 'guardian' },
      ],
    })
    saveTimeLock(true)
    saveShardFlags([true, true, false])
    saveNoAnalytics(true)
    localStorage.setItem('vault:decoy', JSON.stringify({ salt: 's', iv: 'i', ct: 'c', addr: '0x1' }))
    expect(armorRawScore()).toBe(105)
    expect(armorScore()).toBe(ARMOR_SCORE_CAP)
  })
})
