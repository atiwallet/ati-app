import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: [
      'tests/feeConfig.test.ts',
      'tests/feeConfigRoute.test.ts',
      'tests/addressPoison.test.ts',
      'tests/httpsAndSpki.test.ts',
      'tests/preSignGuard.test.ts',
      'tests/dualRpc.test.ts',
      'tests/envCheck.test.ts',
      'tests/dappBrowser.test.ts',
      'tests/security-batch-3.test.ts',
      'tests/feeRouter.test.ts',
      'tests/nativeAddress.test.ts',
      'tests/evmAccounts.test.ts',
      'tests/chainAccounts.test.ts',
      'tests/addressVerifyPhrase.test.ts',
    ],
  },
})
