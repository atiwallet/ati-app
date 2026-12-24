import { describe, test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

const ls = new Map<string, string>()
beforeEach(() => {
  ls.clear()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => ls.get(k) ?? null,
      setItem: (k: string, v: string) => { ls.set(k, v) },
      removeItem: (k: string) => { ls.delete(k) },
      clear: () => { ls.clear() },
    },
  })
})
import { mnemonicToAccount } from 'viem/accounts'
import { deriveEvmAccount, syncChainAddresses } from '../src/lib/evmAccounts.ts'
import { activeAddress } from '../src/lib/chain.ts'
import { deriveTestnetAddress } from '../src/lib/chainTestnet.ts'

const MNEMONIC = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about'

describe('chain address after EVM account switch', () => {
  test('activeAddress keeps derived account, not vault index-0', () => {
    const vaultMain = mnemonicToAccount(MNEMONIC, { addressIndex: 0 }).address
    const account1 = deriveEvmAccount(MNEMONIC, '', 1)

    localStorage.setItem(
      'chain:mainnet:addr',
      account1.address,
    )
    syncChainAddresses(account1.address)
    localStorage.setItem('vault:main', JSON.stringify({ addr: vaultMain }))

    localStorage.setItem('chain:network', 'mainnet')
    assert.equal(activeAddress().toLowerCase(), account1.address.toLowerCase())

    const testnet = deriveTestnetAddress(account1.address)
    localStorage.setItem('chain:network', 'testnet')
    assert.equal(activeAddress().toLowerCase(), testnet.toLowerCase())
  })
})