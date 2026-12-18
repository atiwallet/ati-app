export function isStandalone() {
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}

export function persistStorage() {
  const persist = navigator.storage?.persist?.bind(navigator.storage)
  if (!persist) return
  void persist().catch(() => {})
}

type InstallPrompt = Event & { prompt: () => Promise<void> }

let deferred: InstallPrompt | null = null

export function installPrompt() {
  return deferred
}

export function listenInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as InstallPrompt
    window.dispatchEvent(new Event('ati-install'))
  })
}

export async function runInstallPrompt() {
  const prompt = deferred
  if (!prompt) return
  deferred = null
  await prompt.prompt()
}

export function registerWorker() {
  if (!('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
