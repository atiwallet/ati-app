export const ENV_WARNING =
  'Security notice: this environment may be jailbroken/rooted, managed, screen-sharing, or proxied. You can continue using the wallet.'

export type EnvSignal = 'jailbreak' | 'mdm' | 'screenShare' | 'proxy'

export type EnvCheckResult = {
  hits: EnvSignal[]
  warning: string | null
  blocked: false
}

export type EnvProbe = {
  jailbreak?: () => boolean | Promise<boolean>
  mdm?: () => boolean | Promise<boolean>
  screenShare?: () => boolean | Promise<boolean>
  proxy?: () => boolean | Promise<boolean>
}

type NativeSecurityBridge = {
  isJailbroken?: () => boolean
  isRooted?: () => boolean
  hasMdmProfile?: () => boolean
  isScreenCaptured?: () => boolean
  isProxied?: () => boolean
}

declare global {
  interface Window {
    AtiNative?: NativeSecurityBridge
    __atiScreenSharing?: boolean
  }
}

let screenShareHookInstalled = false

export function markScreenSharing(active: boolean) {
  if (typeof window === 'undefined') return
  window.__atiScreenSharing = active
}

export function installScreenShareHook() {
  if (typeof window === 'undefined' || screenShareHookInstalled) return
  const media = navigator.mediaDevices
  if (!media || typeof media.getDisplayMedia !== 'function') {
    screenShareHookInstalled = true
    return
  }
  const original = media.getDisplayMedia.bind(media)
  media.getDisplayMedia = async (constraints?: DisplayMediaStreamOptions) => {
    const stream = await original(constraints)
    markScreenSharing(true)
    for (const track of stream.getTracks()) {
      track.addEventListener('ended', () => {
        const live = stream.getTracks().some(item => item.readyState === 'live')
        if (!live) markScreenSharing(false)
      })
    }
    return stream
  }
  screenShareHookInstalled = true
}

function demoFlags(search = typeof window === 'undefined' ? '' : window.location.search) {
  const params = new URLSearchParams(search)
  return {
    jailbreak: params.get('envJailbreak') === '1',
    mdm: params.get('envMdm') === '1',
    screenShare: params.get('screenShare') === '1' || params.get('envScreenShare') === '1',
    proxy: params.get('envProxy') === '1',
  }
}

export function detectJailbreak(): boolean {
  if (typeof window === 'undefined') return false
  const native = window.AtiNative
  if (native?.isJailbroken?.() || native?.isRooted?.()) return true
  const ua = navigator.userAgent || ''
  return /cydia|substrate|frida|xposed/i.test(ua)
}

export function detectMdm(): boolean {
  if (typeof window === 'undefined') return false
  if (window.AtiNative?.hasMdmProfile?.()) return true
  const managed = (navigator as Navigator & { managed?: unknown }).managed
  return managed != null
}

export function detectScreenShare(): boolean {
  if (typeof window === 'undefined') return false
  if (window.__atiScreenSharing) return true
  if (window.AtiNative?.isScreenCaptured?.()) return true
  if (typeof document !== 'undefined' && document.pictureInPictureElement) return true
  return false
}

export function detectProxy(): boolean {
  if (typeof window === 'undefined') return false
  if (window.AtiNative?.isProxied?.()) return true
  return false
}

export async function runStartupEnvCheck(probe: EnvProbe = {}): Promise<EnvCheckResult> {
  const flags = demoFlags()
  const hits: EnvSignal[] = []

  const jailbreak = probe.jailbreak ? await probe.jailbreak() : detectJailbreak() || flags.jailbreak
  const mdm = probe.mdm ? await probe.mdm() : detectMdm() || flags.mdm
  const screenShare = probe.screenShare ? await probe.screenShare() : detectScreenShare() || flags.screenShare
  const proxy = probe.proxy ? await probe.proxy() : detectProxy() || flags.proxy

  if (jailbreak) hits.push('jailbreak')
  if (mdm) hits.push('mdm')
  if (screenShare) hits.push('screenShare')
  if (proxy) hits.push('proxy')

  return {
    hits,
    warning: hits.length > 0 ? ENV_WARNING : null,
    blocked: false,
  }
}
