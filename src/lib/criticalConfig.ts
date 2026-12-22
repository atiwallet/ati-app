export const CRITICAL_CONFIG = Object.freeze({
  chainId: Object.freeze({
    baseMainnet: 8453,
    baseSepolia: 84532,
  }),
  contracts: Object.freeze({
    feeRouterV1BaseSepolia: '0x7b0812aa3cF2D3f11F4C6E1B997b02e8CE94717E',
    usdtBaseMainnet: '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2',
    usdcBaseMainnet: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    mockUsdtBaseSepolia: '0x1380c6252Ea6d9D6291E7848920E2B9577379825',
    mockUsdcBaseSepolia: '0xe01D167Bedd8860ac54a8D5ADC86895602FBfEA0',
  }),
  fee: Object.freeze({
    verifierPublicKeyHex: '5ea5128b4508553b4b8326fbf1bb3831fbeadead29a5fc1a7cb07bd26d3e37ff',
    feeAddress: '0xdAC2415af3f28E0BDf2968E5bA76539EF5F8f2a3',
    /** Net recipient amount must be at least this (6 decimals) to route via FeeRouterV1. */
    serviceMinNetUnits6: 3_330_000,
    /** Service fee = net * bps / 10_000 (rounded down). */
    serviceFeeBps: 1000,
  }),
})

export type TrustedNetwork = 'mainnet' | 'testnet'

export function expectedChainId(network: TrustedNetwork): number {
  return network === 'testnet'
    ? CRITICAL_CONFIG.chainId.baseSepolia
    : CRITICAL_CONFIG.chainId.baseMainnet
}

export function expectedTokenAddresses(network: TrustedNetwork): { usdt: string; usdc: string } {
  if (network === 'testnet') {
    return {
      usdt: CRITICAL_CONFIG.contracts.mockUsdtBaseSepolia,
      usdc: CRITICAL_CONFIG.contracts.mockUsdcBaseSepolia,
    }
  }
  return {
    usdt: CRITICAL_CONFIG.contracts.usdtBaseMainnet,
    usdc: CRITICAL_CONFIG.contracts.usdcBaseMainnet,
  }
}

export function expectedFeeRouter(network: TrustedNetwork): string | null {
  return network === 'testnet' ? CRITICAL_CONFIG.contracts.feeRouterV1BaseSepolia : null
}
