import { argon2id } from 'hash-wasm'
import { bytesToHex, getAddress, isAddress } from 'viem'
import { mnemonicToAccount, privateKeyToAccount } from 'viem/accounts'
import {
  generateMnemonicPhrase,
  normalizePrivateKey,
  type MnemonicLang,
} from './mnemonic'
import { normalizePassphrase } from './passphrase'
import { registerDevice } from './device'

export const KDF = { salt: 16, iter: 3, mem: 65536, out: 32, parallelism: 1 } as const
export const KDF_PARAMS = { mem: 65536, iter: 3, parallelism: 1, hashLen: 32 } as const

export type AuthMode = 'pin4' | 'password'
export type SecretKind = 'mnemonic' | 'privateKey' | 'watch'
export type WatchKind = 'evm' | 'bitcoin' | 'solana'

export async function deriveKey(password: string, salt: Uint8Array) {
  const raw = await argon2id({
    password, salt,
    parallelism: KDF.parallelism,
    iterations: KDF.iter,
    memorySize: KDF.mem,
    hashLength: KDF.out,
    outputType: 'binary',
  })
  return crypto.subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

export type Vault = {
  v: 1
  kdf: 'argon2id'
  salt: string
  iv: string
  ct: string
  addr: `0x${string}`
  cipher?: 'AES-256-GCM'
  kdfParams?: typeof KDF_PARAMS
  authMode?: AuthMode
  secretKind?: SecretKind
  watchKind?: WatchKind
  watchAddress?: string
  mnemonicLang?: MnemonicLang
  hasPassphrase?: boolean
  ppSalt?: string
  ppIv?: string
  ppCt?: string
  isDecoy?: boolean
}

export const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
export const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

export function vaultSecretKind(v: Vault): SecretKind {
  if (v.secretKind === 'privateKey') return 'privateKey'
  if (v.secretKind === 'watch') return 'watch'
  return 'mnemonic'
}

export function vaultIsWatch(v: Vault | null | undefined) {
  return v?.secretKind === 'watch'
}

export function vaultHasPassphrase(v: Vault) {
  return v.hasPassphrase === true
}

export function vaultIsDecoy(v: Vault) {
  return v.isDecoy === true
}

export async function encryptSecret(secret: string, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(KDF.salt))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(secret),
  )
  return {
    salt: b64(salt),
    iv: b64(iv),
    ct: b64(new Uint8Array(ct)),
  }
}

export async function decryptSecret(password: string, salt: string, iv: string, ct: string) {
  const key = await deriveKey(password, unb64(salt))
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(iv) },
    key,
    unb64(ct),
  )
  return new TextDecoder().decode(pt)
}

function accountFromMnemonic(mnemonic: string, addressIndex: number, passphrase: string) {
  const opts = { accountIndex: 0, addressIndex }
  return passphrase
    ? mnemonicToAccount(mnemonic, { ...opts, passphrase })
    : mnemonicToAccount(mnemonic, opts)
}

export function deriveMnemonicAddress(
  mnemonic: string,
  passphrase = '',
  addressIndex = 0,
): `0x${string}` {
  return accountFromMnemonic(mnemonic, addressIndex, normalizePassphrase(passphrase)).address
}

async function sealVault(
  secret: string,
  password: string,
  addr: `0x${string}`,
  authMode: AuthMode,
  extra: Pick<Vault, 'secretKind' | 'watchKind' | 'watchAddress' | 'mnemonicLang' | 'hasPassphrase' | 'ppSalt' | 'ppIv' | 'ppCt' | 'isDecoy'>,
): Promise<Vault> {
  const sealed = await encryptSecret(secret, password)
  return {
    v: 1,
    kdf: 'argon2id',
    cipher: 'AES-256-GCM',
    kdfParams: { ...KDF_PARAMS },
    authMode,
    salt: sealed.salt,
    iv: sealed.iv,
    ct: sealed.ct,
    addr,
    ...extra,
  }
}

async function passphraseFields(password: string, passphrase: string) {
  const normalized = normalizePassphrase(passphrase)
  if (!normalized) return {}
  const sealed = await encryptSecret(normalized, password)
  return {
    hasPassphrase: true as const,
    ppSalt: sealed.salt,
    ppIv: sealed.iv,
    ppCt: sealed.ct,
  }
}

export async function readPassphrase(v: Vault, password: string) {
  if (!vaultHasPassphrase(v)) return ''
  if (!v.ppSalt || !v.ppIv || !v.ppCt) throw new Error('missing passphrase')
  return decryptSecret(password, v.ppSalt, v.ppIv, v.ppCt)
}

export async function createVaultFromMnemonic(
  mnemonic: string,
  password: string,
  accountIndex: number = 0,
  authMode: AuthMode = 'password',
  mnemonicLang: MnemonicLang = 'en',
  passphrase: string = '',
  isDecoy = false,
): Promise<{ vault: Vault; mnemonic: string }> {
  const normalizedPassphrase = normalizePassphrase(passphrase)
  const extra = {
    secretKind: 'mnemonic' as const,
    mnemonicLang,
    ...(await passphraseFields(password, normalizedPassphrase)),
    ...(isDecoy ? { isDecoy: true as const } : {}),
  }
  const vault = await sealVault(
    mnemonic,
    password,
    accountFromMnemonic(mnemonic, accountIndex, normalizedPassphrase).address,
    authMode,
    extra,
  )
  if (accountIndex === 0 && !isDecoy) {
    void registerDevice(mnemonic)
  }
  return { vault, mnemonic }
}

export async function createVault(
  password: string,
  accountIndex: number = 0,
  authMode: AuthMode = 'password',
  passphrase: string = '',
  isDecoy = false,
): Promise<{ vault: Vault; mnemonic: string }> {
  const mnemonic = generateMnemonicPhrase()
  return createVaultFromMnemonic(mnemonic, password, accountIndex, authMode, 'en', passphrase, isDecoy)
}

export async function createVaultFromPrivateKey(
  privateKey: string,
  password: string,
  authMode: AuthMode = 'password',
): Promise<Vault> {
  const normalized = normalizePrivateKey(privateKey)
  if (!normalized) throw new Error('invalid private key')
  const account = privateKeyToAccount(normalized)
  return sealVault(normalized, password, account.address, authMode, { secretKind: 'privateKey' })
}

export async function readSecret(v: Vault, password: string) {
  return decryptSecret(password, v.salt, v.iv, v.ct)
}

export async function readMnemonic(v: Vault, password: string) {
  if (vaultSecretKind(v) !== 'mnemonic') throw new Error('no mnemonic')
  return readSecret(v, password)
}

export async function readPrivateKey(v: Vault, password: string): Promise<`0x${string}`> {
  if (vaultSecretKind(v) === 'watch') throw new Error('no private key')
  const secret = await readSecret(v, password)
  if (vaultSecretKind(v) === 'privateKey') {
    const normalized = normalizePrivateKey(secret)
    if (!normalized) throw new Error('invalid private key')
    return normalized
  }
  const passphrase = await readPassphrase(v, password)
  const hd = accountFromMnemonic(secret, 0, passphrase).getHdKey()
  if (!hd.privateKey) throw new Error('no private key')
  return bytesToHex(hd.privateKey)
}

export async function unlockWatch(v: Vault, password: string) {
  if (!vaultIsWatch(v)) throw new Error('not a watch vault')
  const marker = await readSecret(v, password)
  if (marker !== 'watch-only') throw new Error('invalid watch vault')
  return v.watchAddress || v.addr
}

export async function createWatchVault(
  watchKind: WatchKind,
  watchAddress: string,
  password: string,
  authMode: AuthMode = 'pin4',
): Promise<Vault> {
  const normalized = watchAddress.trim()
  if (watchKind === 'evm') {
    if (!isAddress(normalized)) throw new Error('invalid watch address')
    const addr = getAddress(normalized)
    return sealVault('watch-only', password, addr, authMode, {
      secretKind: 'watch',
      watchKind,
      watchAddress: addr,
    })
  }
  if (!normalized) throw new Error('invalid watch address')
  const addr = '0x0000000000000000000000000000000000000000' as `0x${string}`
  return sealVault('watch-only', password, addr, authMode, {
    secretKind: 'watch',
    watchKind,
    watchAddress: normalized,
  })
}

export async function unlock(v: Vault, password: string, addressIndex: number = 0) {
  const secret = await readSecret(v, password)
  if (vaultSecretKind(v) === 'watch') throw new Error('watch vault has no signing key')
  if (vaultSecretKind(v) === 'privateKey') {
    const normalized = normalizePrivateKey(secret)
    if (!normalized) throw new Error('invalid private key')
    return privateKeyToAccount(normalized)
  }
  const passphrase = await readPassphrase(v, password)
  const sealed = accountFromMnemonic(secret, 0, passphrase)
  if (sealed.address.toLowerCase() !== v.addr.toLowerCase()) {
    throw new Error('address mismatch')
  }
  return addressIndex === 0 ? sealed : accountFromMnemonic(secret, addressIndex, passphrase)
}

export async function resealVaultMnemonic(
  vault: Vault,
  password: string,
  mnemonic: string,
  mnemonicLang: MnemonicLang,
) {
  const passphrase = await readPassphrase(vault, password)
  return createVaultFromMnemonic(
    mnemonic,
    password,
    0,
    vault.authMode ?? 'pin4',
    mnemonicLang,
    passphrase,
    vaultIsDecoy(vault),
  )
}
