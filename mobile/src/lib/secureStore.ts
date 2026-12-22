import * as SecureStore from 'expo-secure-store'
import {
  clearVault as clearVaultWithStore,
  hasVault as hasVaultWithStore,
  loadVault as loadVaultWithStore,
  saveVault as saveVaultWithStore,
  setFaceIdEnabled as setFaceIdEnabledWithStore,
  type SecureStoreAdapter,
  type VaultRecord,
} from './vaultStore'

export { KEYCHAIN_ACCESSIBLE, VAULT_KEYS } from './vaultStore'
export type { SecureStoreAdapter, VaultRecord }

export const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

const memory = new Map<string, string>()

async function nativeAvailable() {
  try {
    return await SecureStore.isAvailableAsync()
  } catch {
    return false
  }
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  if (await nativeAvailable()) {
    await SecureStore.setItemAsync(key, value, SECURE_STORE_OPTIONS)
    return
  }
  memory.set(key, value)
}

export async function getItemAsync(key: string): Promise<string | null> {
  if (await nativeAvailable()) {
    return SecureStore.getItemAsync(key, SECURE_STORE_OPTIONS)
  }
  return memory.get(key) ?? null
}

export async function deleteItemAsync(key: string): Promise<void> {
  if (await nativeAvailable()) {
    await SecureStore.deleteItemAsync(key, SECURE_STORE_OPTIONS)
    return
  }
  memory.delete(key)
}

export const expoSecureStoreAdapter: SecureStoreAdapter = {
  setItemAsync,
  getItemAsync,
  deleteItemAsync,
}

export async function saveVault(record: VaultRecord, store: SecureStoreAdapter = expoSecureStoreAdapter) {
  await saveVaultWithStore(record, store)
}

export async function loadVault(store: SecureStoreAdapter = expoSecureStoreAdapter) {
  return loadVaultWithStore(store)
}

export async function hasVault(store: SecureStoreAdapter = expoSecureStoreAdapter) {
  return hasVaultWithStore(store)
}

export async function clearVault(store: SecureStoreAdapter = expoSecureStoreAdapter) {
  await clearVaultWithStore(store)
}

export async function setFaceIdEnabled(enabled: boolean, store: SecureStoreAdapter = expoSecureStoreAdapter) {
  await setFaceIdEnabledWithStore(enabled, store)
}
