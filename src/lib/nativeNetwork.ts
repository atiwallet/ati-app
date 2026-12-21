import {
  PINNED_API_HOST,
  assertPinnedApiConnection,
  createSpkiPinState,
  type NativePeerPinProvider,
  type PinCheckResult,
  type SpkiPinState,
} from './spkiPin'

export const API_ORIGIN = 'https://api.atiwallet.app'

type NativePinWindow = Window & {
  AtiNative?: NativePeerPinProvider & {
    getPeerSpkiPin?: (host: string) => string | null | Promise<string | null>
  }
}

const pinState: SpkiPinState = createSpkiPinState()
let lastPinResult: PinCheckResult | null = null
const listeners = new Set<(result: PinCheckResult) => void>()

export function getNativePinState() {
  return pinState
}

export function getLastPinResult() {
  return lastPinResult
}

export function subscribePinResult(listener: (result: PinCheckResult) => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function emit(result: PinCheckResult) {
  lastPinResult = result
  for (const listener of listeners) listener(result)
}

export function nativePinProvider(): NativePeerPinProvider | null {
  if (typeof window === 'undefined') return null
  const native = (window as NativePinWindow).AtiNative
  if (!native || typeof native.getPeerSpkiPin !== 'function') return null
  return { getPeerSpkiPin: host => native.getPeerSpkiPin!(host) }
}

export async function pinnedApiFetch(
  input: string,
  init?: RequestInit,
  runtime: {
    fetch?: typeof fetch
    provider?: NativePeerPinProvider | null
    state?: SpkiPinState
  } = {},
): Promise<Response> {
  const url = new URL(input, API_ORIGIN)
  if (url.origin !== API_ORIGIN) {
    throw new Error('pinnedApiFetch only allows https://api.atiwallet.app')
  }

  const provider = runtime.provider === undefined ? nativePinProvider() : runtime.provider
  const state = runtime.state ?? pinState
  if (provider) {
    const result = await assertPinnedApiConnection(PINNED_API_HOST, provider, state)
    emit(result)
    if (!result.accepted) {
      throw new Error(result.warning ?? 'Certificate pin verification failed.')
    }
  }

  const fetchImpl = runtime.fetch ?? globalThis.fetch.bind(globalThis)
  return fetchImpl(url.toString(), init)
}
