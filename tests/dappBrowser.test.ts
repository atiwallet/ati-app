import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  DOMAIN_BAR_LOCK,
  domainTrust,
  fullDomainOf,
  isWhitelistedDomain,
  needsFirstInteractionConfirm,
  parseBrowserUrl,
} from '../src/lib/dappBrowser.ts'

describe('item 15 built-in browser domain bar', () => {
  it('keeps the domain bar permanently visible and non-collapsible', () => {
    assert.equal(DOMAIN_BAR_LOCK.hideable, false)
    assert.equal(DOMAIN_BAR_LOCK.collapsible, false)
    assert.equal(DOMAIN_BAR_LOCK.scrollableAway, false)
  })

  it('shows the full domain and marks whitelisted hosts as verified', () => {
    assert.equal(fullDomainOf('https://atiwallet.app/explore'), 'atiwallet.app')
    assert.equal(fullDomainOf('https://app.atiwallet.app/path'), 'app.atiwallet.app')
    assert.equal(isWhitelistedDomain('https://atiwallet.app'), true)
    assert.equal(domainTrust('https://www.atiwallet.app'), 'verified')
    assert.equal(needsFirstInteractionConfirm('https://atiwallet.app', []), false)
  })

  it('treats unknown domains as unverified and requires a first-interaction confirmation', () => {
    assert.equal(parseBrowserUrl('example.com')?.host, 'example.com')
    assert.equal(fullDomainOf('https://evil.example/login'), 'evil.example')
    assert.equal(domainTrust('https://evil.example'), 'unverified')
    assert.equal(needsFirstInteractionConfirm('https://evil.example', []), true)
    assert.equal(needsFirstInteractionConfirm('https://evil.example', ['evil.example']), false)
  })
})
