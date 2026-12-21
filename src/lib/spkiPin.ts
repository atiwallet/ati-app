export const PINNED_API_HOST = 'api.atiwallet.app'

/** SHA-256 SPKI pin of the current api.atiwallet.app leaf certificate. */
export const PRIMARY_SPKI_PIN = 'Tv68pxEpHVnKFdJukxPE/4X+f6HE+r8d+/g0APphC6Y='

/** SHA-256 SPKI pin of the Google Trust Services WE1 intermediate (backup). */
export const BACKUP_SPKI_PIN = 'kIdp6NNEd8wsugYyyIYFsi1ylMCED3hZbSR8ZFsa/A4='

export const PIN_FAILURE_PROMPT_THRESHOLD = 3

export const PIN_DOWNGRADE_WARNING =
  'Certificate pin verification failed 3 times. The secure connection may have been downgraded. Stop and verify this network before continuing.'

export type PinCheckResult = {
  accepted: boolean
  matched: 'primary' | 'backup' | null
  consecutiveFailures: number
  warning: string | null
}

export type SpkiPinState = {
  consecutiveFailures: number
}

export function createSpkiPinState(): SpkiPinState {
  return { consecutiveFailures: 0 }
}

export function normalizeSpkiPin(pin: string): string {
  return pin.trim().replace(/^sha256\//i, '')
}

export function isAcceptedSpkiPin(pin: string): 'primary' | 'backup' | null {
  const normalized = normalizeSpkiPin(pin)
  if (normalized === PRIMARY_SPKI_PIN) return 'primary'
  if (normalized === BACKUP_SPKI_PIN) return 'backup'
  return null
}

export function verifySpkiPin(pin: string, state: SpkiPinState = createSpkiPinState()): PinCheckResult {
  const matched = isAcceptedSpkiPin(pin)
  if (matched) {
    state.consecutiveFailures = 0
    return {
      accepted: true,
      matched,
      consecutiveFailures: 0,
      warning: null,
    }
  }

  state.consecutiveFailures += 1
  return {
    accepted: false,
    matched: null,
    consecutiveFailures: state.consecutiveFailures,
    warning: state.consecutiveFailures >= PIN_FAILURE_PROMPT_THRESHOLD ? PIN_DOWNGRADE_WARNING : null,
  }
}

export type NativePeerPinProvider = {
  getPeerSpkiPin(host: string): string | null | Promise<string | null>
}

export async function assertPinnedApiConnection(
  host: string,
  provider: NativePeerPinProvider,
  state: SpkiPinState = createSpkiPinState(),
): Promise<PinCheckResult> {
  if (host !== PINNED_API_HOST) {
    return {
      accepted: true,
      matched: null,
      consecutiveFailures: state.consecutiveFailures,
      warning: null,
    }
  }

  const pin = await provider.getPeerSpkiPin(host)
  if (!pin) return verifySpkiPin('', state)
  return verifySpkiPin(pin, state)
}
