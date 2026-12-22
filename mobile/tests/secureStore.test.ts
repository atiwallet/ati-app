import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  KEYCHAIN_ACCESSIBLE,
  VAULT_KEYS,
  clearVault,
  createMemorySecureStore,
  hasVault,
  loadVault,
  saveVault,
} from '../src/lib/vaultStore'

describe('secureStore vault helpers', () => {
  it('uses WHEN_UNLOCKED_THIS_DEVICE_ONLY accessibility', () => {
    const store = createMemorySecureStore()
    const nativeSource = readFileSync(new URL('../src/lib/secureStore.ts', import.meta.url), 'utf8')
    assert.equal(store.lastOptions.keychainAccessible, 'WHEN_UNLOCKED_THIS_DEVICE_ONLY')
    assert.equal(KEYCHAIN_ACCESSIBLE, 'WHEN_UNLOCKED_THIS_DEVICE_ONLY')
    assert.match(nativeSource, /SecureStore\.WHEN_UNLOCKED_THIS_DEVICE_ONLY/)
    assert.match(nativeSource, /setItemAsync/)
    assert.match(nativeSource, /getItemAsync/)
    assert.match(nativeSource, /deleteItemAsync/)
    assert.doesNotMatch(nativeSource, /localStorage/)
  })

  it('stores mnemonic and PIN hash without browser storage', async () => {
    const store = createMemorySecureStore()
    await saveVault(
      {
        mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
        pinHash: 'abc123',
        pinSalt: 'salt',
        faceIdEnabled: true,
        address: '0x9858EfFD232B4033E47d90003D41EC34EcaEda94',
      },
      store,
    )

    assert.equal(await hasVault(store), true)
    const loaded = await loadVault(store)
    assert.ok(loaded)
    assert.equal(loaded?.pinHash, 'abc123')
    assert.equal(loaded?.faceIdEnabled, true)
    assert.equal(store.snapshot()[VAULT_KEYS.mnemonic]?.split(' ').length, 12)

    await clearVault(store)
    assert.equal(await hasVault(store), false)
    assert.equal(await loadVault(store), null)
  })
})
