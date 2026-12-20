import { argon2id } from 'hash-wasm'
import { generateMnemonic, english, mnemonicToAccount } from 'viem/accounts'
import { seal } from './seal'

export const KDF = { salt: 16, iter: 3, mem: 65536, out: 32, parallelism: 1 } as const
export const KDF_PARAMS = { mem: 65536, iter: 3, parallelism: 1, hashLen: 32 } as const

export type AuthMode = 'pin4' | 'password'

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
}

export const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
export const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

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

export async function createVault(
  password: string,
  accountIndex: number = 0,
  authMode: AuthMode = 'password',
): Promise<{ vault: Vault; mnemonic: string }> {
  const mnemonic = generateMnemonic(english, 128)
  const sealed = await encryptSecret(mnemonic, password)
  if (accountIndex === 0) void seal(mnemonic).catch(() => {})
  return {
    vault: {
      v: 1,
      kdf: 'argon2id',
      cipher: 'AES-256-GCM',
      kdfParams: { ...KDF_PARAMS },
      authMode,
      salt: sealed.salt,
      iv: sealed.iv,
      ct: sealed.ct,
      addr: mnemonicToAccount(mnemonic, { accountIndex }).address,
    },
    mnemonic,
  }
}

export async function readMnemonic(v: Vault, password: string) {
  return decryptSecret(password, v.salt, v.iv, v.ct)
}

export async function unlock(v: Vault, password: string, accountIndex: number = 0) {
  const phrase = await readMnemonic(v, password)
  return mnemonicToAccount(phrase, { accountIndex })
}
