import { argon2id } from 'hash-wasm'
import { bytesToHex } from 'viem'
import { mnemonicToAccount } from 'viem/accounts'
import { generateMnemonicPhrase, type MnemonicLang } from './mnemonic'
import { clearVaultTunnelSession } from './vaultTunnelSession'
import { load, save } from './store'

const KDF = { salt: 32, iter: 3, mem: 65536, out: 32, parallelism: 1 } as const
const KDF_PARAMS = { mem: 65536, iter: 3, parallelism: 1, hashLen: 32 } as const
const LEGACY_KDF_PARAMS = { mem: 262144, iter: 4, parallelism: 1, hashLen: 32 } as const

type SafeKdfParams = {
  mem: number
  iter: number
  parallelism: number
  hashLen: number
}

function resolveKdfParams(v: SafeBlob): SafeKdfParams {
  return v.kdfParams ?? LEGACY_KDF_PARAMS
}

async function deriveKey(password: string, salt: Uint8Array, params: SafeKdfParams = KDF_PARAMS) {
  const raw = await argon2id({
    password,
    salt,
    parallelism: params.parallelism,
    iterations: params.iter,
    memorySize: params.mem,
    hashLength: params.hashLen,
    outputType: 'binary',
  })
  return crypto.subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

type SafeBlob = {
  v: 1
  kdf: 'argon2id'
  salt: string
  iv: string
  ct: string
  mnemonicLang?: MnemonicLang
  kdfParams?: SafeKdfParams
}

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const SAFE_ADDR_KEY = 'vault:safe:addr'

let mnemonic: string | null = null
let addressIndex = 0

function rememberSafeAddress(phrase: string) {
  const addr = mnemonicToAccount(phrase, { accountIndex: 1, addressIndex: 0 }).address
  localStorage.setItem(SAFE_ADDR_KEY, addr)
  return addr
}

export function readStoredSafeAddress(): `0x${string}` | null {
  const stored = localStorage.getItem(SAFE_ADDR_KEY)
  return stored && /^0x[0-9a-fA-F]{40}$/.test(stored) ? stored as `0x${string}` : null
}

export function hasSafe() {
  return load('safe') != null
}

export function isSafeUnlocked() {
  return mnemonic != null
}

export function clearSafe() {
  mnemonic = null
  addressIndex = 0
  clearVaultTunnelSession()
}

export function peekSafeMnemonic(): string | null {
  return mnemonic
}

async function sealSafe(pw: string, phrase: string, mnemonicLang: MnemonicLang) {
  const salt = crypto.getRandomValues(new Uint8Array(KDF.salt))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(pw, salt)
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(phrase),
  )
  const blob: SafeBlob = {
    v: 1,
    kdf: 'argon2id',
    salt: b64(salt),
    iv: b64(iv),
    ct: b64(new Uint8Array(ct)),
    mnemonicLang,
    kdfParams: { ...KDF_PARAMS },
  }
  save('safe', blob)
  mnemonic = phrase
  addressIndex = 0
  rememberSafeAddress(phrase)
  return phrase
}

export function readSafeMnemonicLang(): MnemonicLang {
  const raw = load('safe')
  if (!raw || typeof raw !== 'object') return 'en'
  const lang = (raw as SafeBlob).mnemonicLang
  return lang ?? 'en'
}

export async function createSafe(pw: string) {
  return sealSafe(pw, generateMnemonicPhrase(), 'en')
}

export async function rewriteSafeMnemonic(pw: string, phrase: string, mnemonicLang: MnemonicLang) {
  await readSafeMnemonic(pw)
  return sealSafe(pw, phrase, mnemonicLang)
}

export async function unlockSafe(pw: string) {
  const raw = load('safe')
  if (!raw || typeof raw !== 'object') throw new Error('no safe')
  const v = raw as SafeBlob
  if (!v.salt || !v.iv || !v.ct) throw new Error('no safe')
  const key = await deriveKey(pw, unb64(v.salt), resolveKdfParams(v))
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(v.iv) },
    key,
    unb64(v.ct),
  )
  mnemonic = new TextDecoder().decode(pt)
  addressIndex = 0
  rememberSafeAddress(mnemonic)
  return mnemonic
}

export async function readSafeMnemonic(pw: string) {
  if (mnemonic) return mnemonic
  const raw = load('safe')
  if (!raw || typeof raw !== 'object') throw new Error('no safe')
  const v = raw as SafeBlob
  if (!v.salt || !v.iv || !v.ct) throw new Error('no safe')
  const key = await deriveKey(pw, unb64(v.salt), resolveKdfParams(v))
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(v.iv) },
    key,
    unb64(v.ct),
  )
  return new TextDecoder().decode(pt)
}

async function privateKeyFromPhrase(phrase: string): Promise<`0x${string}`> {
  const hd = mnemonicToAccount(phrase, {
    accountIndex: 1,
    addressIndex: 0,
  }).getHdKey()
  if (!hd.privateKey) throw new Error('no private key')
  return bytesToHex(hd.privateKey)
}

export async function readSafePrivateKey(pw: string): Promise<`0x${string}`> {
  if (mnemonic) return privateKeyFromPhrase(mnemonic)
  const phrase = await readSafeMnemonic(pw)
  return privateKeyFromPhrase(phrase)
}

export function currentSafeAddress(): `0x${string}` | null {
  if (!mnemonic) return null
  return mnemonicToAccount(mnemonic, {
    accountIndex: 1,
    addressIndex: 0,
  }).address
}

export function peekSafeAddressFromMnemonic(phrase: string): `0x${string}` {
  return mnemonicToAccount(phrase, {
    accountIndex: 1,
    addressIndex: 0,
  }).address
}

export function nextAddress(): `0x${string}` {
  if (!mnemonic) throw new Error('safe locked')
  const account = mnemonicToAccount(mnemonic, {
    accountIndex: 1,
    addressIndex,
  })
  addressIndex += 1
  return account.address
}
