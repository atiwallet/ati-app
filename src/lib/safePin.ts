const PIN_KEY = 'vault:safe:pin8'
const FACE_KEY = 'vault:safe:face'
const FACE_SECRET_KEY = 'vault:safe:face-secret'

export function isEightDigitPin(value: string) {
  return /^\d{8}$/.test(value)
}

export function markSafePin8() {
  localStorage.setItem(PIN_KEY, '8')
}

export function isSafePin8() {
  return localStorage.getItem(PIN_KEY) === '8'
}

export function enableSafeFaceUnlock(pin: string) {
  if (!isEightDigitPin(pin)) throw new Error('invalid safe pin')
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
  return pin && isEightDigitPin(pin) ? pin : null
}
