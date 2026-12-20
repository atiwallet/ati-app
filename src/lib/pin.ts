import { load } from './store'
import type { Vault } from './vault'

export type AuthMode = 'pin4' | 'password'

const PIN_KEY = 'vault:main:pin'
const AUTH_KEY = 'vault:main:auth'

export function markAuthMode(mode: AuthMode) {
  localStorage.setItem(AUTH_KEY, mode)
  if (mode === 'pin4') localStorage.setItem(PIN_KEY, '4')
  else localStorage.removeItem(PIN_KEY)
}

export function markPinMode() {
  markAuthMode('pin4')
}

export function readAuthMode(): AuthMode | null {
  const stored = localStorage.getItem(AUTH_KEY)
  if (stored === 'pin4' || stored === 'password') return stored
  const vault = load('main') as Vault | null
  if (vault?.authMode === 'pin4' || vault?.authMode === 'password') return vault.authMode
  if (localStorage.getItem(PIN_KEY) === '4') return 'pin4'
  return null
}

export function isPinMode() {
  return readAuthMode() === 'pin4'
}

export function isFourDigitPin(value: string) {
  return /^\d{4}$/.test(value)
}

export function isCustomPassword(value: string) {
  return value.length >= 8
}
