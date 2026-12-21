import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  enforceHttps,
  HSTS_HEADER_VALUE,
  hstsHeaderConfigured,
  httpsUpgradeUrl,
} from '../src/lib/httpsGuard.ts'
import {
  BACKUP_SPKI_PIN,
  createSpkiPinState,
  PIN_DOWNGRADE_WARNING,
  PIN_FAILURE_PROMPT_THRESHOLD,
  PRIMARY_SPKI_PIN,
  verifySpkiPin,
} from '../src/lib/spkiPin.ts'
import { pinnedApiFetch } from '../src/lib/nativeNetwork.ts'

describe('item 11 HTTPS upgrade and HSTS preload', () => {
  it('upgrades public HTTP URLs to HTTPS and leaves localhost alone', () => {
    assert.equal(httpsUpgradeUrl('http://atiwallet.app/wallet'), 'https://atiwallet.app/wallet')
    assert.equal(httpsUpgradeUrl('https://atiwallet.app/wallet'), null)
    assert.equal(httpsUpgradeUrl('http://localhost:5173/'), null)
    assert.equal(httpsUpgradeUrl('http://127.0.0.1:4173/'), null)
  })

  it('redirects via location.replace when an HTTP page is opened', () => {
    let replaced = ''
    const next = enforceHttps({
      href: 'http://app.atiwallet.app/',
      replace: url => {
        replaced = url
      },
    })
    assert.equal(next, 'https://app.atiwallet.app/')
    assert.equal(replaced, 'https://app.atiwallet.app/')
  })

  it('configures the HSTS preload header in public/_headers', () => {
    const headers = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8')
    assert.equal(HSTS_HEADER_VALUE, 'max-age=31536000; includeSubDomains; preload')
    assert.equal(hstsHeaderConfigured(headers), true)
    assert.match(headers, /Strict-Transport-Security: max-age=31536000; includeSubDomains; preload/)
  })
})

describe('item 11 native SPKI dual-fingerprint pinning', () => {
  it('accepts the primary pin and the backup pin', () => {
    const state = createSpkiPinState()
    const primary = verifySpkiPin(PRIMARY_SPKI_PIN, state)
    assert.equal(primary.accepted, true)
    assert.equal(primary.matched, 'primary')

    const backup = verifySpkiPin(`sha256/${BACKUP_SPKI_PIN}`, state)
    assert.equal(backup.accepted, true)
    assert.equal(backup.matched, 'backup')
  })

  it('rejects a rotated or unknown certificate SPKI fingerprint', () => {
    const result = verifySpkiPin('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', createSpkiPinState())
    assert.equal(result.accepted, false)
    assert.equal(result.matched, null)
    assert.equal(result.consecutiveFailures, 1)
    assert.equal(result.warning, null)
  })

  it('prompts after 3 consecutive pin failures and resets after a success', () => {
    const state = createSpkiPinState()
    verifySpkiPin('unknown-1', state)
    verifySpkiPin('unknown-2', state)
    const third = verifySpkiPin('unknown-3', state)
    assert.equal(PIN_FAILURE_PROMPT_THRESHOLD, 3)
    assert.equal(third.consecutiveFailures, 3)
    assert.equal(third.warning, PIN_DOWNGRADE_WARNING)

    const recovered = verifySpkiPin(BACKUP_SPKI_PIN, state)
    assert.equal(recovered.accepted, true)
    assert.equal(state.consecutiveFailures, 0)
  })

  it('rejects native fetches when the presented pin is unknown', async () => {
    const state = createSpkiPinState()
    await assert.rejects(
      () => pinnedApiFetch('https://api.atiwallet.app/v1/sync', { method: 'POST' }, {
        state,
        provider: { getPeerSpkiPin: () => 'rotated-or-unknown-pin' },
        fetch: async () => new Response('ok'),
      }),
      /Certificate pin verification failed/,
    )
  })

  it('allows native fetches when the backup pin is presented', async () => {
    const response = await pinnedApiFetch('https://api.atiwallet.app/v1/sync', { method: 'POST' }, {
      state: createSpkiPinState(),
      provider: { getPeerSpkiPin: () => BACKUP_SPKI_PIN },
      fetch: async () => new Response('pinned-ok', { status: 200 }),
    })
    assert.equal(await response.text(), 'pinned-ok')
  })
})
