import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.aureaterra.ati',
  appName: 'ATI Wallet',
  webDir: 'dist',
  ios: {
    scheme: 'ATI Wallet',
  },
  android: {
    allowMixedContent: false,
  },
}

export default config
