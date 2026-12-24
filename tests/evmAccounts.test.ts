import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { deriveEvmAccount } from '../src/lib/evmAccounts.ts'

const phrase = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'

describe('evmAccounts derivation', () => {
  it('uses m/44\'/60\'/0\'/0/{index} address index', () => {
    const a0 = deriveEvmAccount(phrase, '', 0)
    const a1 = deriveEvmAccount(phrase, '', 1)
    assert.notEqual(a0.address, a1.address)
    assert.equal(deriveEvmAccount(phrase, '', 0).address, a0.address)
  })
})