const PIN_KEY = 'vault:safe:pin8'
const FACE_KEY = 'vault:safe:face'
const FACE_SECRET_KEY = 'vault:safe:face-secret'

export const SAFE_PIN_LENGTH = 6

export function isSixDigitPin(value: string) {
  return /^\d{6}$/.test(value)
}

export function markSafePin8() {
  localStorage.setItem(PIN_KEY, '8')
}

export function isSafePin8() {
  return localStorage.getItem(PIN_KEY) === '8'
}

export function enableSafeFaceUnlock(pin: string) {
  if (!isSixDigitPin(pin)) throw new Error('invalid safe pin')
  localStorage.setItem(FACE_KEY, '1')
  localStorage.setItem(FACE_SECRET_KEY, pin)
}

export function disableSafeFaceUnlock() {
  localStorage.removeItem(FACE_KEY)
  localStorage.removeItem(FACE_SECRET_KEY)
}

export function isSafeFaceUnlockEnabled() {
  return localStorage.getItem(FACE_KEY) === '1' && Boolean(localStorage.getItem(FACE_SECRET_KEY))
}

export function readSafeFaceSecret() {
  if (!isSafeFaceUnlockEnabled()) return null
  const pin = localStorage.getItem(FACE_SECRET_KEY)
  return pin && isSixDigitPin(pin) ? pin : null
}
