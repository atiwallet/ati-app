import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/feeConfig.test.ts', 'tests/security-batch-3.test.ts'],
  },
})
