import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ENV_WARNING, runStartupEnvCheck } from '../src/lib/envCheck.ts'

describe('item 14 startup environment security check', () => {
  it('returns no warning when every probe is clean', async () => {
    const result = await runStartupEnvCheck({
      jailbreak: () => false,
      mdm: () => false,
      screenShare: () => false,
      proxy: () => false,
    })
    assert.deepEqual(result.hits, [])
    assert.equal(result.warning, null)
    assert.equal(result.blocked, false)
  })

  it('shows a yellow warning for screen sharing without blocking usage', async () => {
    const result = await runStartupEnvCheck({
      jailbreak: () => false,
      mdm: () => false,
      screenShare: () => true,
      proxy: () => false,
    })
    assert.deepEqual(result.hits, ['screenShare'])
    assert.equal(result.warning, ENV_WARNING)
    assert.equal(result.blocked, false)
  })

  it('reports jailbreak, MDM, and proxy hits independently', async () => {
    const jailbreak = await runStartupEnvCheck({
      jailbreak: () => true,
      mdm: () => false,
      screenShare: () => false,
      proxy: () => false,
    })
    const mdm = await runStartupEnvCheck({
      jailbreak: () => false,
      mdm: () => true,
      screenShare: () => false,
      proxy: () => false,
    })
    const proxy = await runStartupEnvCheck({
      jailbreak: () => false,
      mdm: () => false,
      screenShare: () => false,
      proxy: () => true,
    })
    assert.deepEqual(jailbreak.hits, ['jailbreak'])
    assert.deepEqual(mdm.hits, ['mdm'])
    assert.deepEqual(proxy.hits, ['proxy'])
    assert.equal(jailbreak.blocked, false)
    assert.equal(mdm.blocked, false)
    assert.equal(proxy.blocked, false)
  })
})
