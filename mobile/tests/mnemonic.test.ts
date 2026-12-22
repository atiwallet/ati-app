import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { deriveEthAddress } from '../src/lib/hd'
import {
  generateEnglishMnemonic,
  isValidEnglishMnemonic,
  normalizeMnemonic,
  splitMnemonic,
} from '../src/lib/mnemonic'

const VECTOR = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'

describe('mnemonic', () => {
  it('generates a valid 12-word English phrase', () => {
    const phrase = generateEnglishMnemonic()
    const words = splitMnemonic(phrase)
    assert.equal(words.length, 12)
    assert.equal(isValidEnglishMnemonic(phrase), true)
  })

  it('normalizes whitespace and validates the BIP39 checksum', () => {
    assert.equal(normalizeMnemonic(`  ${VECTOR.replaceAll(' ', '   ')}  `), VECTOR)
    assert.equal(isValidEnglishMnemonic(VECTOR), true)
    assert.equal(isValidEnglishMnemonic('abandon abandon abandon'), false)
    assert.equal(isValidEnglishMnemonic(VECTOR.replace('about', 'zoo')), false)
  })

  it('derives the standard Ethereum address for the BIP39 test vector', () => {
    assert.equal(deriveEthAddress(VECTOR), '0x9858EfFD232B4033E47d90003D41EC34EcaEda94')
  })
})
