import { useState } from 'react'
import { Caret } from '../components/Icons'
import {
  applyTheme,
  loadTheme,
  saveTheme,
  saveTunnelVisible,
  type ThemeMode,
} from '../lib/ui'
import type { Fiat } from '../lib/fiat'
import FiatSelect from './FiatSelect'

type Props = {
  onBack: () => void
  tunnelVisible: boolean
  onTunnelVisible: (on: boolean) => void
  fiat: Fiat
  onFiatChange: (fiat: Fiat) => void
}

const THEME_OPTS: { value: ThemeMode; label: string }[] = [
  { value: 'dark', label: '深色' },
  { value: 'light', label: '米白' },
  { value: 'system', label: '跟随系统' },
]

export default function Settings({
  onBack,
  tunnelVisible,
  onTunnelVisible,
  fiat,
  onFiatChange,
}: Props) {
  const [on, setOn] = useState(tunnelVisible)
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme())
  const [page, setPage] = useState<'settings' | 'fiat'>('settings')

  if (page === 'fiat') {
    return (
      <FiatSelect
        onBack={() => setPage('settings')}
        onSelect={onFiatChange}
      />
    )
  }

  return (
    <div className="subpage">
      <header className="sub-top">
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">设置</h1>
      </header>
      <main className="sub-body settings-body">
        <div className="settings-group">
          <div className="settings-group-title">货币</div>
          <button type="button" className="settings-row" onClick={() => setPage('fiat')}>
            <span className="settings-row-label">计价法币</span>
            <span className="settings-row-value">
              {fiat.symbol} {fiat.code}
              <Caret size={14} />
            </span>
          </button>
        </div>

        <div className="settings-group">
          <div className="settings-group-title">外观</div>
          <label className="settings-row">
            <span className="settings-row-label">主题颜色</span>
            <select
              className="settings-select"
              value={theme}
              onChange={e => {
                const v = e.target.value as ThemeMode
                setTheme(v)
                saveTheme(v)
                applyTheme(v)
              }}
            >
              {THEME_OPTS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="settings-group">
          <div className="settings-group-title">安全</div>
          <label className="settings-row">
            <span className="settings-row-label">显示量子隧道入口</span>
            <input
              className="settings-switch"
              type="checkbox"
              checked={on}
              onChange={e => {
                const v = e.target.checked
                setOn(v)
                saveTunnelVisible(v)
                onTunnelVisible(v)
              }}
            />
          </label>
        </div>
      </main>
    </div>
  )
}
