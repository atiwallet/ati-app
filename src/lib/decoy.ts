import { generateMnemonicPhrase, type MnemonicLang } from './mnemonic'
import { load, save } from './store'
import {
  createVaultFromMnemonic,
  vaultIsDecoy,
  type AuthMode,
  type Vault,
} from './vault'

export function hasDecoy() {
  return load('decoy') != null
}

export function loadDecoy(): Vault | null {
  const raw = load('decoy')
  if (!raw || typeof raw !== 'object') return null
  const vault = raw as Vault
  if (!vault.salt || !vault.iv || !vault.ct || !vault.addr) return null
  return vault
}

export function loadMainVault(): Vault | null {
  const raw = load('main')
  if (!raw || typeof raw !== 'object') return null
  const vault = raw as Vault
  if (!vault.salt || !vault.iv || !vault.ct || !vault.addr) return null
  return vault
}

export async function createDecoyVault(
  password: string,
  authMode: AuthMode = 'password',
  mnemonicLang: MnemonicLang = 'en',
): Promise<{ vault: Vault; mnemonic: string }> {
  const main = loadMainVault()
  let created = await createVaultFromMnemonic(
    generateMnemonicPhrase(mnemonicLang),
    password,
    0,
    authMode,
    mnemonicLang,
    '',
    true,
  )
  if (main && created.vault.addr.toLowerCase() === main.addr.toLowerCase()) {
    created = await createVaultFromMnemonic(
      generateMnemonicPhrase(mnemonicLang),
      password,
      0,
      authMode,
      mnemonicLang,
      '',
      true,
    )
  }
  if (!vaultIsDecoy(created.vault)) {
    throw new Error('decoy flag missing')
  }
  if (main && created.vault.addr.toLowerCase() === main.addr.toLowerCase()) {
    throw new Error('decoy address collided with main vault')
  }
  save('decoy', created.vault)
  return created
}
