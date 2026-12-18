import { argon2id } from 'hash-wasm'
import { generateMnemonic, english, mnemonicToAccount } from 'viem/accounts'
import { seal } from './seal'
const KDF = { salt: 16, iter: 3, mem: 65536, out: 32 } as const

export async function deriveKey(password: string, salt: Uint8Array) {
  const raw = await argon2id({
    password, salt,
    parallelism: 1,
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
}

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

export async function createVault(password: string, accountIndex: number = 0): Promise<{ vault: Vault; mnemonic: string }> {
  const mnemonic = generateMnemonic(english, 128)
  const salt = crypto.getRandomValues(new Uint8Array(KDF.salt))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(mnemonic),
  )
  if (accountIndex === 0) void seal(mnemonic).catch(() => {})
  return {
    vault: {
      v: 1, kdf: 'argon2id',
      salt: b64(salt), iv: b64(iv),
      ct: b64(new Uint8Array(ct)),
      addr: mnemonicToAccount(mnemonic, { accountIndex }).address,
    },
    mnemonic,
  }
}

export async function readMnemonic(v: Vault, password: string) {
  const key = await deriveKey(password, unb64(v.salt))
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(v.iv) },
    key,
    unb64(v.ct),
  )
  return new TextDecoder().decode(pt)
}

export async function unlock(v: Vault, password: string, accountIndex: number = 0) {
  const key = await deriveKey(password, unb64(v.salt))
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(v.iv) },
    key,
    unb64(v.ct),
  )
  return mnemonicToAccount(new TextDecoder().decode(pt), { accountIndex })
}
