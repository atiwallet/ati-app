import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getAddress } from 'viem'
import {
  addressVerificationWords,
  parseCounterpartyVerifyPhrase,
  verifyPhrasesMatch,
} from '../src/lib/addressVerifyPhrase.ts'

describe('address verification phrase', () => {
  it('maps keccak256(address) first 4 bytes to BIP39 words', () => {
    const addr = getAddress('0x0000000000000000000000000000000000000001')
    const words = addressVerificationWords(addr)
    assert.equal(words?.length, 4)
    assert.equal(words?.join(' '), addressVerificationWords(addr.toLowerCase())?.join(' '))
    assert.equal(words?.join(' '), addressVerificationWords(addr)!.join(' '))
  })

  it('returns null for empty input', () => {
    assert.equal(addressVerificationWords(''), null)
    assert.equal(addressVerificationWords('   '), null)
  })

  it('detects mismatch when counterparty phrase differs', () => {
    const addr = getAddress('0x1111111111111111111111111111111111111111')
    const words = addressVerificationWords(addr)!
    assert.equal(verifyPhrasesMatch(words.join(' '), addr), true)
    assert.equal(verifyPhrasesMatch('abandon abandon abandon abandon', addr), false)
  })

  it('parses four valid BIP39 words case-insensitively', () => {
    assert.deepEqual(parseCounterpartyVerifyPhrase('Abandon ABANDON abandon aBanDon'), [
      'abandon',
      'abandon',
      'abandon',
      'abandon',
    ])
    assert.equal(parseCounterpartyVerifyPhrase('abandon abandon abandon'), null)
  })
})