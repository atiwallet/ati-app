export const KEYCHAIN_ACCESSIBLE = 'WHEN_UNLOCKED_THIS_DEVICE_ONLY' as const

export const VAULT_KEYS = {
  mnemonic: 'ati.wallet.mnemonic',
  pinHash: 'ati.wallet.pinHash',
  pinSalt: 'ati.wallet.pinSalt',
  faceId: 'ati.wallet.faceId',
  address: 'ati.wallet.address',
} as const

export type SecureStoreAdapter = {
  setItemAsync: (key: string, value: string) => Promise<void>
  getItemAsync: (key: string) => Promise<string | null>
  deleteItemAsync: (key: string) => Promise<void>
}

export type VaultRecord = {
  mnemonic: string
  pinHash: string
  pinSalt: string
  faceIdEnabled: boolean
  address: string
}

export function createMemorySecureStore(): SecureStoreAdapter & {
  snapshot: () => Record<string, string>
  lastOptions: { keychainAccessible: typeof KEYCHAIN_ACCESSIBLE }
} {
  const data = new Map<string, string>()
  return {
    lastOptions: { keychainAccessible: KEYCHAIN_ACCESSIBLE },
    snapshot: () => Object.fromEntries(data.entries()),
    async setItemAsync(key, value) {
      data.set(key, value)
    },
    async getItemAsync(key) {
      return data.get(key) ?? null
    },
    async deleteItemAsync(key) {
      data.delete(key)
    },
  }
}

export async function saveVault(record: VaultRecord, store: SecureStoreAdapter) {
  await store.setItemAsync(VAULT_KEYS.mnemonic, record.mnemonic)
  await store.setItemAsync(VAULT_KEYS.pinHash, record.pinHash)
  await store.setItemAsync(VAULT_KEYS.pinSalt, record.pinSalt)
  await store.setItemAsync(VAULT_KEYS.faceId, record.faceIdEnabled ? '1' : '0')
  await store.setItemAsync(VAULT_KEYS.address, record.address)
}

export async function loadVault(store: SecureStoreAdapter): Promise<VaultRecord | null> {
  const mnemonic = await store.getItemAsync(VAULT_KEYS.mnemonic)
  const pinHash = await store.getItemAsync(VAULT_KEYS.pinHash)
  const pinSalt = await store.getItemAsync(VAULT_KEYS.pinSalt)
  const faceId = await store.getItemAsync(VAULT_KEYS.faceId)
  const address = await store.getItemAsync(VAULT_KEYS.address)
  if (!mnemonic || !pinHash || !pinSalt) return null
  return {
    mnemonic,
    pinHash,
    pinSalt,
    faceIdEnabled: faceId === '1',
    address: address ?? '',
  }
}

export async function hasVault(store: SecureStoreAdapter) {
  return (await loadVault(store)) !== null
}

export async function clearVault(store: SecureStoreAdapter) {
  await Promise.all(Object.values(VAULT_KEYS).map(key => store.deleteItemAsync(key)))
}

export async function setFaceIdEnabled(enabled: boolean, store: SecureStoreAdapter) {
  await store.setItemAsync(VAULT_KEYS.faceId, enabled ? '1' : '0')
}
