const PIN_KEY = 'vault:main:pin'

export function markPinMode() {
  localStorage.setItem(PIN_KEY, '4')
}

export function isPinMode() {
  return localStorage.getItem(PIN_KEY) === '4'
}

export function isFourDigitPin(value: string) {
  return /^\d{4}$/.test(value)
}
