type NativeSecureBridge = {
  setSecureFlag?: (enabled: boolean) => void
  setFlagSecure?: (enabled: boolean) => void
  FLAG_SECURE?: (enabled: boolean) => void
}

type NativeWindow = Window & {
  ATIWalletNative?: NativeSecureBridge
  AtiNative?: NativeSecureBridge
  Android?: NativeSecureBridge
  webkit?: { messageHandlers?: { atiSecure?: { postMessage: (payload: unknown) => void } } }
}

export const SCREENSHOT_NOTICE = '请勿截图'

function nativeBridges(): NativeSecureBridge[] {
  if (typeof window === 'undefined') return []
  const host = window as NativeWindow
  return [host.ATIWalletNative, host.AtiNative, host.Android].filter(
    (bridge): bridge is NativeSecureBridge => Boolean(bridge),
  )
}

export function hasNativeScreenshotBridge() {
  if (nativeBridges().length > 0) return true
  if (typeof window === 'undefined') return false
  return Boolean((window as NativeWindow).webkit?.messageHandlers?.atiSecure)
}

export function setNativeScreenshotProtection(enabled: boolean) {
  let hooked = false
  for (const bridge of nativeBridges()) {
    if (typeof bridge.setSecureFlag === 'function') {
      bridge.setSecureFlag(enabled)
      hooked = true
    }
    if (typeof bridge.setFlagSecure === 'function') {
      bridge.setFlagSecure(enabled)
      hooked = true
    }
    if (typeof bridge.FLAG_SECURE === 'function') {
      bridge.FLAG_SECURE(enabled)
      hooked = true
    }
  }
  if (typeof window !== 'undefined') {
    const handler = (window as NativeWindow).webkit?.messageHandlers?.atiSecure
    if (handler) {
      handler.postMessage({ flagSecure: enabled })
      hooked = true
    }
  }
  return hooked
}

export function enableScreenshotProtection() {
  return setNativeScreenshotProtection(true)
}

export function disableScreenshotProtection() {
  return setNativeScreenshotProtection(false)
}
