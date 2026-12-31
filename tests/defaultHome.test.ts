import { beforeEach, describe, expect, it } from 'vitest'
import { loadDefaultHome, saveDefaultHome } from '../src/lib/ui'

class MemoryStorage implements Storage {
  private data = new Map<string, string>()
  get length() { return this.data.size }
  clear() { this.data.clear() }
  getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null }
  key(index: number) { return [...this.data.keys()][index] ?? null }
  removeItem(key: string) { this.data.delete(key) }
  setItem(key: string, value: string) { this.data.set(key, value) }
}

describe('default home screen', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true })
  })

  it('defaults to the main wallet and remembers the vault choice', () => {
    expect(loadDefaultHome()).toBe('main')
    expect(saveDefaultHome('vault')).toBe('vault')
    expect(loadDefaultHome()).toBe('vault')
    expect(saveDefaultHome('main')).toBe('main')
    expect(localStorage.getItem('ui:default-home')).toBe('main')
  })

  it('falls back to the main wallet for any other stored value', () => {
    localStorage.setItem('ui:default-home', 'profile')
    expect(loadDefaultHome()).toBe('main')
  })
})
