import { beforeEach, describe, expect, it } from 'vitest'
import { createVault, unlock } from '../src/lib/vault'
import { ensureDefaultEvmSlot, readActiveEvmIndex, resetEvmWalletState } from '../src/lib/evmAccounts'

class MemoryStorage {
  #data = new Map<string, string>()
  clear() { this.#data.clear() }
  getItem(key: string) { return this.#data.has(key) ? this.#data.get(key)! : null }
  setItem(key: string, value: string) { this.#data.set(key, String(value)) }
  removeItem(key: string) { this.#data.delete(key) }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
})

beforeEach(() => localStorage.clear())

describe('wallet create with stale EVM index', () => {
  it('unlock returns the active derived account after the sealed address matches', async () => {
    localStorage.setItem('wallet:evm-active-index', '3')
    localStorage.setItem('wallet:evm-slot-indices', '[0,3]')
    const { vault } = await createVault('1234', 0, 'pin4')
    ensureDefaultEvmSlot()
    expect(readActiveEvmIndex()).toBe(3)
    const account = await unlock(vault, '1234', readActiveEvmIndex())
    expect(account.address).not.toBe(vault.addr)
    const sealed = await unlock(vault, '1234', 0)
    expect(sealed.address).toBe(vault.addr)
  })

  it('resetEvmWalletState allows unlock after create with stale index', async () => {
    localStorage.setItem('wallet:evm-active-index', '3')
    resetEvmWalletState()
    const { vault } = await createVault('1234', 0, 'pin4')
    ensureDefaultEvmSlot()
    expect(readActiveEvmIndex()).toBe(0)
    const account = await unlock(vault, '1234', readActiveEvmIndex())
    expect(account.address).toBe(vault.addr)
  })
})