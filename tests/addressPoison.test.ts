import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  canSendDespitePoisonWarning,
  detectAddressPoison,
  POISON_WARNING,
  sharesPrefixAndSuffix,
} from '../src/lib/addressPoison.ts'

const WHITELIST = '0x1111111111111111111111111111111111111111'
const SPOOFED = '0x111111ffffffffffffffffffffffffffff111111'
const UNRELATED = '0x2222222222222222222222222222222222222222'

describe('item 10 address poisoning detection', () => {
  it('flags a spoofed address that shares prefix and suffix with a whitelist entry', () => {
    const shared = sharesPrefixAndSuffix(SPOOFED, WHITELIST)
    assert.equal(shared.match, true)
    assert.ok((shared.prefixLength ?? 0) >= 4)
    assert.ok((shared.suffixLength ?? 0) >= 4)

    const result = detectAddressPoison(SPOOFED, [WHITELIST])
    assert.equal(result.poisoned, true)
    assert.equal(result.warning, '疑似投毒地址')
    assert.equal(result.warning, POISON_WARNING)
    assert.equal(result.matchedWhitelist, WHITELIST)
  })

  it('does not flag the exact whitelist address or an unrelated address', () => {
    assert.equal(detectAddressPoison(WHITELIST, [WHITELIST]).poisoned, false)
    assert.equal(detectAddressPoison(UNRELATED, [WHITELIST]).poisoned, false)
    assert.equal(detectAddressPoison('not-an-address', [WHITELIST]).poisoned, false)
  })

  it('matches 4, 5, and 6 character prefix/suffix windows', () => {
    const known = '0xabcdef1234567890abcdef1234567890abcdef12'
    const spoof4 = '0xabcd001234567890abcdef1234567890abcdef12'
    const spoof6 = '0xabcdefaaaaaaaaaaaaaaaaaaaaaaaaaaabcdef12'
    assert.equal(detectAddressPoison(spoof4, [known]).poisoned, true)
    assert.equal(detectAddressPoison(spoof6, [known]).poisoned, true)
  })

  it('warns only and never blocks sending', () => {
    assert.equal(canSendDespitePoisonWarning(SPOOFED, [WHITELIST]), true)
    assert.equal(detectAddressPoison(SPOOFED, [WHITELIST]).poisoned, true)
  })
})
