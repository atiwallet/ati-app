export function persistStorage() {
  const persist = navigator.storage?.persist?.bind(navigator.storage)
  if (!persist) return
  void persist().catch(() => {})
}

export function registerWorker() {
  if (!('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
