import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  encodePayTokenExactCalldata,
  planFeeRoute,
  parseHumanAmount,
  scaleFeeThreshold,
  serviceFeeFromNet,
} from '../src/lib/feeRouter.ts'

describe('feeRouter planning', () => {
  it('uses direct transfer below 3.33 USDT net', () => {
    const net = parseHumanAmount('3.32', 6)!
    const plan = planFeeRoute(net, 6)
    assert.equal(plan.mode, 'direct')
    assert.equal(plan.total, net)
  })

  it('routes via FeeRouter at 3.33 USDT net with 10% fee', () => {
    const net = parseHumanAmount('5', 6)!
    const plan = planFeeRoute(net, 6)
    assert.equal(plan.mode, 'feeRouter')
    if (plan.mode !== 'feeRouter') return
    assert.equal(plan.net, 5_000_000n)
    assert.equal(plan.fee, 500_000n)
    assert.equal(plan.total, 5_500_000n)
  })

  it('scales threshold for 18-decimal tokens', () => {
    assert.equal(scaleFeeThreshold(6), 3_330_000n)
    assert.equal(scaleFeeThreshold(18), 3_330_000n * 10n ** 12n)
  })

  it('encodes payTokenExact selector 0x61ff6df2', () => {
    const data = encodePayTokenExactCalldata(
      '0x1380c6252Ea6d9D6291E7848920E2B9577379825',
      '0x1111111111111111111111111111111111111111',
      5_000_000n,
      '0xdAC2415af3f28E0BDf2968E5bA76539EF5F8f2a3',
      500_000n,
    )
    assert.equal(data.slice(0, 10), '0x61ff6df2')
  })

  it('serviceFeeFromNet rounds down', () => {
    assert.equal(serviceFeeFromNet(1_000_001n), 100_000n)
  })
})