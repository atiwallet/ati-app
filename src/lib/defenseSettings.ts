export type DefenseToggleKey =
  | 'safeSend'
  | 'scamProtection'
  | 'swapProtection'
  | 'swapControl'
  | 'prioritySupport'

const PREFIX = 'defense:toggle:'

export function loadDefenseToggle(key: DefenseToggleKey): boolean {
  return localStorage.getItem(`${PREFIX}${key}`) === '1'
}

export function saveDefenseToggle(key: DefenseToggleKey, on: boolean) {
  localStorage.setItem(`${PREFIX}${key}`, on ? '1' : '0')
}