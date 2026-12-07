const TUNNEL_KEY = 'ui:tunnel'
const THEME_KEY = 'ui:theme'

export type ThemeMode = 'dark' | 'light' | 'system'

export function loadTunnelVisible(): boolean {
  const s = localStorage.getItem(TUNNEL_KEY)
  if (s === null) return true
  return s !== '0' && s !== 'false'
}

export function saveTunnelVisible(on: boolean) {
  localStorage.setItem(TUNNEL_KEY, on ? '1' : '0')
}

export function loadTheme(): ThemeMode {
  const s = localStorage.getItem(THEME_KEY)
  if (s === 'light' || s === 'dark' || s === 'system') return s
  return 'dark'
}

export function saveTheme(mode: ThemeMode) {
  localStorage.setItem(THEME_KEY, mode)
}

export function applyTheme(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode
}
