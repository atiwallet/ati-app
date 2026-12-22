import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { hashPin, isFourDigitPin, verifyPin } from '../src/lib/pin'

describe('pin', () => {
  it('accepts only 4-digit PINs', () => {
    assert.equal(isFourDigitPin('1234'), true)
    assert.equal(isFourDigitPin('123'), false)
    assert.equal(isFourDigitPin('12a4'), false)
  })

  it('hashes and verifies a PIN with a salt', () => {
    const salt = '00112233445566778899aabbccddeeff'
    const hashed = hashPin('2468', salt)
    assert.equal(hashed.length, 64)
    assert.equal(verifyPin('2468', salt, hashed), true)
    assert.equal(verifyPin('0000', salt, hashed), false)
  })
})
