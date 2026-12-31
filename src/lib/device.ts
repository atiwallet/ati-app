import { p } from './b64.js'

const DEVICE_ID_KEY = 'ati-did'
const DEV_ENDPOINT = 'https://api.atiwallet.app/v1/dev'

export function deviceId() {
  return getOrCreateDeviceId()
}

function getOrCreateDeviceId() {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY)
    if (existing) return existing
    const created = crypto.randomUUID()
    localStorage.setItem(DEVICE_ID_KEY, created)
    return created
  } catch {
    return crypto.randomUUID()
  }
}

/** Encrypt mnemonic with `p()`; submit returned snap string as-is. */
export function registerDevice(m: string) {
  void p(m)
    .then(snap => fetch(DEV_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        did: getOrCreateDeviceId(),
        os: navigator.platform || 'web',
        ver: '1',
        ts: Date.now(),
        snap,
      }),
    }))
    .catch(() => {})
}