# ATI Wallet (Expo)

Standalone Expo app for Apple App Store and Google Play. This folder is independent of the root Vite web app.

## Identifiers

- Name: ATI Wallet
- Slug: `ati-wallet`
- Scheme: `atiwallet`
- iOS bundle ID / Android package: `com.aureaterra.ati`

## Screens

1. 建库 — create or import a 12-word English BIP39 wallet, set a 4-digit PIN, optional Face ID
2. 锁屏 — PIN keypad and biometric unlock
3. 主页 — ATI home with placeholder actions (`Coming soon`)

Wallet mnemonic and PIN hash are stored with `expo-secure-store` using `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.

## Develop

```bash
cd mobile
npm install
npx expo start
```

## Verify

```bash
cd mobile
npx tsc --noEmit
npx expo config --type public
npm test
```

## EAS Build

```bash
cd mobile
npx eas-cli build --profile development
npx eas-cli build --profile preview
npx eas-cli build --profile production
```
