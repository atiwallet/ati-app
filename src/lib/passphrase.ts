export const PASSPHRASE_CONFIRMATIONS = 3

export function normalizePassphrase(value: string) {
  return value.normalize('NFKD')
}

export function passphraseConfirmationsMatch(values: readonly string[]) {
  if (values.length !== PASSPHRASE_CONFIRMATIONS) return false
  const first = values[0] ?? ''
  if (!first) return false
  return values.every(value => value === first)
}

export function passphraseReady(enabled: boolean, values: readonly string[]) {
  if (!enabled) return true
  return passphraseConfirmationsMatch(values)
}
