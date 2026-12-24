import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, it } from 'vitest'
import {
  INITIAL_CEREMONY,
  ceremonyCanEnter,
  reduceCeremony,
} from '../src/lib/vaultCeremony'
import { appendVaultLog, clearVaultLog, readVaultLog } from '../src/lib/vaultLog'
import {
  bindChannel,
  boundChannelCount,
  notifiedChannelsText,
  saveBoundChannels,
} from '../src/lib/vaultChannels'
import {
  markShardBacked,
  saveShardFlags,
  shardBackupCount,
  shardOffsiteHint,
  shardProgressLabel,
  shardsComplete,
} from '../src/lib/vaultShards'
import { markVaultFaceDone } from '../src/lib/vaultFace'
import { addWhitelistAddress } from '../src/lib/vaultWhitelist'
import { readVaultStatus } from '../src/lib/vaultStatus'
import { VAULT_APPROVED_COPY, vaultForbiddenCopy } from '../src/lib/vaultCopy'

class MemoryStorage {
  #data = new Map<string, string>()
  getItem(key: string) {
    return this.#data.has(key) ? this.#data.get(key)! : null
  }
  setItem(key: string, value: string) {
    this.#data.set(key, String(value))
  }
  removeItem(key: string) {
    this.#data.delete(key)
  }
  clear() {
    this.#data.clear()
  }
}

const storage = new MemoryStorage()
Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })

function seedSafe() {
  storage.setItem('vault:safe', JSON.stringify({ v: 1 }))
}

beforeEach(() => {
  storage.clear()
})

describe('A2 unlock ceremony', () => {
  it('requires password, face, then progress before enter', () => {
    let state = INITIAL_CEREMONY
    assert.equal(state.step, 'password')
    assert.equal(ceremonyCanEnter(state), false)

    state = reduceCeremony(state, { type: 'face-ok' })
    assert.equal(state.step, 'password')

    state = reduceCeremony(state, { type: 'password-ok' })
    assert.equal(state.step, 'face')
    assert.equal(ceremonyCanEnter(state), false)

    state = reduceCeremony(state, { type: 'progress-done' })
    assert.equal(state.step, 'face')

    state = reduceCeremony(state, { type: 'face-ok' })
    assert.equal(state.step, 'progress')
    assert.equal(ceremonyCanEnter(state), false)

    state = reduceCeremony(state, { type: 'progress-done' })
    assert.equal(ceremonyCanEnter(state), true)
  })

  it('cancel at any step returns to the password lock screen', () => {
    let state = reduceCeremony(INITIAL_CEREMONY, { type: 'password-ok' })
    state = reduceCeremony(state, { type: 'cancel' })
    assert.deepEqual(state, INITIAL_CEREMONY)

    state = reduceCeremony(INITIAL_CEREMONY, { type: 'password-ok' })
    state = reduceCeremony(state, { type: 'face-ok' })
    state = reduceCeremony(state, { type: 'cancel' })
    assert.deepEqual(state, INITIAL_CEREMONY)
    assert.equal(ceremonyCanEnter(state), false)
  })
})

describe('A3/A7 security status card', () => {
  it('renders the 4-row status card in Quantum Vault Settings, not on Vault Home', () => {
    const src = readFileSync(new URL('../src/pages/Safe.tsx', import.meta.url), 'utf8')
    const homeStart = src.lastIndexOf('return (\n    <div className="qw">')
    const settingsStart = src.indexOf("if (panel === 'settings')")
    assert.equal(homeStart > 0, true)
    assert.equal(settingsStart > 0, true)
    const home = src.slice(homeStart)
    const settings = src.slice(settingsStart, homeStart)
    assert.equal(home.includes('<VaultStatusCard'), false)
    assert.equal(settings.includes('<VaultStatusCard onJump={jump} />'), true)
    assert.equal(home.includes('qw-brand'), true)
    assert.equal(home.includes('vault-home-top'), false)
    assert.equal(home.includes("t('copyLocalKey')"), false)
    assert.equal(settings.includes("t('copyLocalKey')"), true)
    assert.equal(home.includes('vault_garuda'), false)
    assert.equal(home.includes('VaultWatermark'), false)
  })

  it('shows the gold garuda watermark on SafeGate only', () => {
    const gate = readFileSync(new URL('../src/pages/SafeGate.tsx', import.meta.url), 'utf8')
    const home = readFileSync(new URL('../src/pages/Safe.tsx', import.meta.url), 'utf8')
    const chrome = readFileSync(new URL('../src/components/VaultChrome.tsx', import.meta.url), 'utf8')
    assert.equal(gate.includes('watermark'), true)
    assert.equal(chrome.includes('/vault_garuda.png'), true)
    assert.equal(home.includes('vault_garuda'), false)
    assert.equal(home.includes('VaultWatermark'), false)
    assert.equal(home.includes('watermark'), false)
  })

  it('shows 1/3 shard backup with the off-site prompt and incomplete shards', () => {
    seedSafe()
    saveShardFlags([true, false, false])
    const rows = readVaultStatus()
    const shards = rows.find(row => row.id === 'shards')
    assert.equal(shardBackupCount(), 1)
    assert.equal(shardProgressLabel(1), '已备份 1/3 片')
    assert.equal(shardOffsiteHint(1), '建议再存 1 片到异地')
    assert.equal(shards?.complete, false)
    assert.equal(shards?.detail, '已备份 1/3 片')
    assert.equal(shards?.hint, '建议再存 1 片到异地')
    assert.equal(rows.find(row => row.id === 'password')?.complete, true)
    assert.equal(rows.find(row => row.id === 'face')?.complete, false)
    assert.equal(rows.find(row => row.id === 'whitelist')?.incompleteLabel, '未完成')
  })

  it('marks shards complete at 2/3 and 3/3 without the off-site prompt', () => {
    seedSafe()
    markVaultFaceDone()
    addWhitelistAddress('0xabc')
    saveShardFlags([true, true, false])
    let shards = readVaultStatus().find(row => row.id === 'shards')
    assert.equal(shardProgressLabel(2), '已备份 2/3 片')
    assert.equal(shardOffsiteHint(2), '')
    assert.equal(shardsComplete(2), true)
    assert.equal(shards?.complete, true)
    assert.equal(shards?.hint, '')

    markShardBacked(2)
    shards = readVaultStatus().find(row => row.id === 'shards')
    assert.equal(shardBackupCount(), 3)
    assert.equal(shardProgressLabel(3), '已备份 3/3 片')
    assert.equal(shards?.complete, true)
    assert.equal(readVaultStatus().every(row => row.complete), true)
  })
})

describe('A4 local security log', () => {
  it('appends timestamped enter/transfer/settings rows and clears them', () => {
    const t0 = 1_700_000_000_000
    appendVaultLog('enter', t0)
    appendVaultLog('transfer', t0 + 1000)
    appendVaultLog('settings', t0 + 2000)
    const rows = readVaultLog()
    assert.equal(rows.length, 3)
    assert.deepEqual(rows.map(row => row.kind), ['enter', 'transfer', 'settings'])
    assert.equal(rows[0]?.at, t0)
    assert.equal(storage.getItem('vault:security-log')?.includes('enter'), true)
    clearVaultLog()
    assert.deepEqual(readVaultLog(), [])
    assert.equal(storage.getItem('vault:security-log'), null)
  })

  it('never uploads log rows', () => {
    const src = readFileSync(new URL('../src/lib/vaultLog.ts', import.meta.url), 'utf8')
    assert.equal(/fetch\s*\(|XMLHttpRequest|navigator\.sendBeacon/.test(src), false)
  })
})

describe('A5 transfer receipt channel count', () => {
  it('reports 1 vs 2 bound channels', () => {
    saveBoundChannels(['email'])
    assert.equal(boundChannelCount(), 1)
    assert.equal(notifiedChannelsText(1), '已通知 1 个渠道')

    bindChannel('device')
    assert.equal(boundChannelCount(), 2)
    assert.equal(notifiedChannelsText(2), '已通知 2 个渠道')
  })
})

describe('A6 vault copy compliance', () => {
  it('keeps approved vault copy and finds zero forbidden phrases', () => {
    const zh = readFileSync(new URL('../src/lib/i18n/locales/zh.ts', import.meta.url), 'utf8')
    for (const phrase of VAULT_APPROVED_COPY) {
      assert.equal(zh.includes(phrase), true, `missing approved phrase ${phrase}`)
    }

    const skip = new Set(['node_modules', 'dist', '.git'])
    const hits: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (skip.has(name)) continue
        const path = join(dir, name)
        const stat = statSync(path)
        if (stat.isDirectory()) {
          walk(path)
          continue
        }
        if (!/\.(ts|tsx|js|mjs|css|json|html|md|txt)$/.test(name)) continue
        const text = readFileSync(path, 'utf8')
        for (const phrase of vaultForbiddenCopy()) {
          if (text.includes(phrase)) hits.push(`${path}: ${phrase}`)
        }
      }
    }
    walk(join(process.cwd()))
    assert.deepEqual(hits, [])
  })
})
