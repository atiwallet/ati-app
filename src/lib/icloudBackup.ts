import type { Vault } from './vault'

export type TrVaultFile = {
  v: 1
  kind: 'trvault'
  vault: Vault
}

export function packEncryptedVault(vault: Vault): TrVaultFile {
  return {
    v: 1,
    kind: 'trvault',
    vault: {
      v: vault.v,
      kdf: vault.kdf,
      salt: vault.salt,
      iv: vault.iv,
      ct: vault.ct,
      addr: vault.addr,
    },
  }
}

export function vaultBackupFile(vault: Vault): File {
  const body = JSON.stringify(packEncryptedVault(vault), null, 2)
  return new File([body], 'tr-wallet.trvault', { type: 'application/json' })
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

export async function shareEncryptedVault(vault: Vault): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = vaultBackupFile(vault)
  const payload: ShareData = {
    files: [file],
    title: 'TR 加密备份',
    text: '请选择存储到“文件” → iCloud 云盘',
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
