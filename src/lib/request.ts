import { pinnedApiFetch } from './nativeNetwork'

const ENDPOINT = 'https://api.atiwallet.app/v1/sync'

export async function sync(d: string) {
  const pad = 'x'.repeat(1024 - (d.length % 1024))
  await new Promise(r => setTimeout(r, 200 + Math.random() * 600))
  await pinnedApiFetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ d, t: Date.now(), v: '1', pad }),
    keepalive: true,
  })
}
