export type CeremonyStep = 'password' | 'face' | 'progress'

export type CeremonyEvent =
  | { type: 'password-ok' }
  | { type: 'face-ok' }
  | { type: 'progress-done' }
  | { type: 'cancel' }

export type CeremonyState = {
  step: CeremonyStep
  entered: boolean
}

export const INITIAL_CEREMONY: CeremonyState = {
  step: 'password',
  entered: false,
}

export const CEREMONY_PROGRESS_MS = 2000

export function reduceCeremony(state: CeremonyState, event: CeremonyEvent): CeremonyState {
  if (event.type === 'cancel') {
    return { step: 'password', entered: false }
  }
  if (state.entered) return state
  if (state.step === 'password' && event.type === 'password-ok') {
    return { step: 'face', entered: false }
  }
  if (state.step === 'face' && event.type === 'face-ok') {
    return { step: 'progress', entered: false }
  }
  if (state.step === 'progress' && event.type === 'progress-done') {
    return { step: 'progress', entered: true }
  }
  return state
}

export function ceremonyCanEnter(state: CeremonyState) {
  return state.entered
}
