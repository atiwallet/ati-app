const KEY = 'ui:tunnel'

export function loadTunnelVisible(): boolean {
  const s = localStorage.getItem(KEY)
  if (s === null) return true
  return s !== '0' && s !== 'false'
}

export function saveTunnelVisible(on: boolean) {
  localStorage.setItem(KEY, on ? '1' : '0')
}
