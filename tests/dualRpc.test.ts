import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { queryDualRpc, RPC_MISMATCH_WARNING, verifyDualRpcReads } from '../src/lib/dualRpc.ts'

function jsonRpc(result: string) {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

describe('item 13 dual-source parallel RPC verification', () => {
  it('agrees when both independent RPC sources return the same value', async () => {
    const result = await queryDualRpc('eth_chainId', [], {
      network: 'mainnet',
      fetch: async () => jsonRpc('0x2105'),
    })
    assert.equal(result.agreed, true)
    assert.equal(result.warning, null)
    assert.equal(result.primary, '0x2105')
    assert.equal(result.secondary, '0x2105')
  })

  it('returns a yellow-banner warning when the two RPC sources disagree', async () => {
    let calls = 0
    const result = await queryDualRpc('eth_getBalance', ['0x1111111111111111111111111111111111111111', 'latest'], {
      network: 'mainnet',
      fetch: async () => {
        calls += 1
        return jsonRpc(calls === 1 ? '0x1' : '0x2')
      },
    })
    assert.equal(result.agreed, false)
    assert.equal(result.warning, RPC_MISMATCH_WARNING)
    assert.match(result.warning ?? '', /RPC sources disagree/)
  })

  it('surfaces the mismatch warning from the combined chain-read helper', async () => {
    const result = await verifyDualRpcReads('0x1111111111111111111111111111111111111111', {
      forceMismatch: true,
    })
    assert.equal(result.agreed, false)
    assert.equal(result.warning, RPC_MISMATCH_WARNING)
  })
})
