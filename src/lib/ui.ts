const TUNNEL_KEY = 'ui:tunnel'
const THEME_KEY = 'ui:theme'
const QUANTUM_KEY = 'ui:quantum'
const PRO_KEY = 'ui:pro'
const SHAMIR_KEY = 'ui:shamir'
const TUNNEL_ORB_KEY = 'ui:tunnel-orb'
const DEFAULT_HOME_KEY = 'ui:default-home'

export type DefaultHome = 'main' | 'vault'

export type ThemeMode = 'dark' | 'light' | 'system' | 'gray' | 'blush'
export type TunnelOrbStyle = 'ati' | 'badger'
export type QuantumTheme = 'silver' | 'green'

export function loadPro(): boolean {
  return localStorage.getItem(PRO_KEY) === '1'
}

export function savePro(on: boolean) {
  localStorage.setItem(PRO_KEY, on ? '1' : '0')
  return on
}

export function loadShamirPurchased(): boolean {
  return localStorage.getItem(SHAMIR_KEY) === '1'
}

export function saveShamirPurchased(on: boolean) {
  localStorage.setItem(SHAMIR_KEY, on ? '1' : '0')
  return on
}

export function shardFlowUnlocked() {
  return loadPro() || loadShamirPurchased()
}

export function loadDefaultHome(): DefaultHome {
  return localStorage.getItem(DEFAULT_HOME_KEY) === 'vault' ? 'vault' : 'main'
}

export function saveDefaultHome(value: DefaultHome) {
  localStorage.setItem(DEFAULT_HOME_KEY, value === 'vault' ? 'vault' : 'main')
  return loadDefaultHome()
}

export function loadTunnelVisible(): boolean {
  const s = localStorage.getItem(TUNNEL_KEY)
  if (s === null) return true
  return s !== '0' && s !== 'false'
}

export function saveTunnelVisible(on: boolean) {
  localStorage.setItem(TUNNEL_KEY, on ? '1' : '0')
}

export function loadTunnelOrbStyle(): TunnelOrbStyle {
  return localStorage.getItem(TUNNEL_ORB_KEY) === 'badger' ? 'badger' : 'ati'
}

export function saveTunnelOrbStyle(style: TunnelOrbStyle) {
  localStorage.setItem(TUNNEL_ORB_KEY, style)
}

export function loadTheme(): ThemeMode {
  const s = localStorage.getItem(THEME_KEY)
  if (s === 'light' || s === 'dark' || s === 'system' || s === 'gray' || s === 'blush') return s
  return 'dark'
}

export function saveTheme(mode: ThemeMode) {
  localStorage.setItem(THEME_KEY, mode)
}

export function applyTheme(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode
  const resolved =
    mode === 'system'
      ? window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark'
      : mode === 'light' || mode === 'blush'
        ? 'light'
        : 'dark'
  document.documentElement.style.colorScheme = resolved
}

export function loadQuantum(): QuantumTheme {
  const s = localStorage.getItem(QUANTUM_KEY)
  if (s === 'green' || s === 'silver') return s
  return 'silver'
}

export function saveQuantum(theme: QuantumTheme) {
  localStorage.setItem(QUANTUM_KEY, theme)
}

export function applyQuantum(theme: QuantumTheme) {
  document.documentElement.dataset.quantum = theme
}
