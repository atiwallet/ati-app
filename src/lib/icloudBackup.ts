import { decryptSecret, encryptSecret, KDF_PARAMS, type Vault } from './vault'
import { loadLang, translate } from './i18n'

export type VaultFileKind = 'ativault' | 'trvault'

export type TrVaultFileV1 = {
  v: 1
  kind: VaultFileKind
  vault: Vault
}

export type TrVaultFileV2 = {
  v: 2
  kind: VaultFileKind
  alg: {
    kdf: 'argon2id'
    kdfParams: typeof KDF_PARAMS
    cipher: 'AES-256-GCM'
  }
  salt: string
  iv: string
  ct: string
  addr: `0x${string}`
  exportedAt: string
}

export type TrVaultFile = TrVaultFileV1 | TrVaultFileV2

export async function packExportVault(mnemonic: string, exportPassword: string, addr: `0x${string}`): Promise<TrVaultFileV2> {
  const sealed = await encryptSecret(mnemonic, exportPassword)
  return {
    v: 2,
    kind: 'ativault',
    alg: {
      kdf: 'argon2id',
      kdfParams: { ...KDF_PARAMS },
      cipher: 'AES-256-GCM',
    },
    salt: sealed.salt,
    iv: sealed.iv,
    ct: sealed.ct,
    addr,
    exportedAt: new Date().toISOString(),
  }
}

export function vaultBackupFile(envelope: TrVaultFile): File {
  const body = JSON.stringify(envelope, null, 2)
  return new File([body], 'ati-wallet.ativault', { type: 'application/json' })
}

export async function decryptTrVaultFile(raw: string, password: string): Promise<{ mnemonic: string; addr?: string; version: 1 | 2 }> {
  const parsed = JSON.parse(raw) as TrVaultFile
  if (!parsed || (parsed.kind !== 'ativault' && parsed.kind !== 'trvault')) throw new Error('invalid vault file')
  if (parsed.v === 2) {
    const mnemonic = await decryptSecret(password, parsed.salt, parsed.iv, parsed.ct)
    return { mnemonic, addr: parsed.addr, version: 2 }
  }
  if (parsed.v === 1 && parsed.vault) {
    const mnemonic = await decryptSecret(password, parsed.vault.salt, parsed.vault.iv, parsed.vault.ct)
    return { mnemonic, addr: parsed.vault.addr, version: 1 }
  }
  throw new Error('unsupported trvault')
}

function downloadFile(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function shareEncryptedVault(
  mnemonic: string,
  exportPassword: string,
  addr: `0x${string}`,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const envelope = await packExportVault(mnemonic, exportPassword, addr)
  const file = vaultBackupFile(envelope)
  const payload: ShareData = {
    files: [file],
    title: translate(loadLang(), 'shareBackupTitle'),
    text: translate(loadLang(), 'shareBackupText'),
  }
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
  if (typeof nav.share === 'function' && nav.canShare?.(payload)) {
    try {
      await nav.share(payload)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    }
  }
  downloadFile(file)
  return 'downloaded'
}
