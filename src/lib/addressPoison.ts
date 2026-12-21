import { normalizeAddress } from './addressBook'

export const POISON_WARNING = '疑似投毒地址'
export const POISON_PREFIX_SUFFIX_LENGTHS = [4, 5, 6] as const

export type PoisonMatch = {
  poisoned: boolean
  warning: typeof POISON_WARNING | null
  matchedWhitelist: string | null
  prefixLength: number | null
  suffixLength: number | null
}

function hexBody(address: string): string | null {
  const normalized = normalizeAddress(address)
  return normalized ? normalized.slice(2) : null
}

export function sharesPrefixAndSuffix(candidate: string, known: string): {
  match: boolean
  prefixLength: number | null
  suffixLength: number | null
} {
  const left = hexBody(candidate)
  const right = hexBody(known)
  if (!left || !right || left === right) {
    return { match: false, prefixLength: null, suffixLength: null }
  }

  for (const prefixLength of POISON_PREFIX_SUFFIX_LENGTHS) {
    for (const suffixLength of POISON_PREFIX_SUFFIX_LENGTHS) {
      if (
        left.slice(0, prefixLength) === right.slice(0, prefixLength)
        && left.slice(-suffixLength) === right.slice(-suffixLength)
      ) {
        return { match: true, prefixLength, suffixLength }
      }
    }
  }

  return { match: false, prefixLength: null, suffixLength: null }
}

export function detectAddressPoison(candidate: string, whitelist: string[]): PoisonMatch {
  const normalized = normalizeAddress(candidate)
  if (!normalized) {
    return {
      poisoned: false,
      warning: null,
      matchedWhitelist: null,
      prefixLength: null,
      suffixLength: null,
    }
  }

  for (const known of whitelist) {
    const knownNormalized = normalizeAddress(known)
    if (!knownNormalized || knownNormalized === normalized) continue
    const shared = sharesPrefixAndSuffix(normalized, knownNormalized)
    if (shared.match) {
      return {
        poisoned: true,
        warning: POISON_WARNING,
        matchedWhitelist: knownNormalized,
        prefixLength: shared.prefixLength,
        suffixLength: shared.suffixLength,
      }
    }
  }

  return {
    poisoned: false,
    warning: null,
    matchedWhitelist: null,
    prefixLength: null,
    suffixLength: null,
  }
}

export function canSendDespitePoisonWarning(_candidate: string, _whitelist: string[]): boolean {
  return true
}
