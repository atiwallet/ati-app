import { useRef, useState } from 'react'
import { Caret } from '../components/Icons'
import {
  APP_VERSION,
  activeAddress,
  loadDevOn,
  loadDevOpen,
  loadNetwork,
  saveDevOn,
  saveDevOpen,
  saveNetwork,
  type Network,
} from '../lib/chain'
import {
  applyQuantum,
  applyTheme,
  loadQuantum,
  loadTheme,
  saveQuantum,
  saveTheme,
  saveTunnelVisible,
  type QuantumTheme,
  type ThemeMode,
} from '../lib/ui'
import type { Fiat } from '../lib/fiat'
import FiatSelect from './FiatSelect'
import PullRefresh from '../components/PullRefresh'
import HeaderLogo from '../components/HeaderLogo'
import VaultBackup from './VaultBackup'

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
  { value: 'gray', label: '深灰色' },
  { value: 'blush', label: '粉白色' },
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
  const [quantum, setQuantum] = useState<QuantumTheme>(() => loadQuantum())
  const [page, setPage] = useState<'settings' | 'fiat' | 'backup-main' | 'backup-safe'>('settings')
  const [crash, setCrash] = useState(false)
  const [devOpen, setDevOpen] = useState(() => loadDevOpen())
  const [devOn, setDevOn] = useState(() => loadDevOn())
  const [network, setNetwork] = useState<Network>(() => loadNetwork())
  const versionTaps = useRef(0)
  const versionTapTimer = useRef<number>(0)
  const shownAddress = activeAddress()

  if (crash) throw new Error('test_crash')

  if (page === 'backup-main' || page === 'backup-safe') {
    return (
      <VaultBackup
        kind={page === 'backup-main' ? 'main' : 'safe'}
        onBack={() => setPage('settings')}
      />
    )
  }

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
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">设置</h1>
      </header>
      <PullRefresh
        top={56}
        onRefresh={() => {
          setOn(tunnelVisible)
          const nextTheme = loadTheme()
          setTheme(nextTheme)
          applyTheme(nextTheme)
          const nextQuantum = loadQuantum()
          setQuantum(nextQuantum)
          applyQuantum(nextQuantum)
        }}
      />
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
          <div className="settings-row">
            <span className="settings-row-label">量子主题</span>
            <div className="quantum-swatches" role="group" aria-label="量子主题">
              {(['green', 'silver'] as const).map(q => (
                <button
                  key={q}
                  type="button"
                  className={`quantum-swatch quantum-swatch-${q}${quantum === q ? ' is-on' : ''}`}
                  aria-label={q === 'green' ? '绿色' : '银色'}
                  aria-pressed={quantum === q}
                  onClick={() => {
                    setQuantum(q)
                    saveQuantum(q)
                    applyQuantum(q)
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="settings-group">
          <div className="settings-group-title">安全</div>
          <button type="button" className="settings-row" onClick={() => setPage('backup-main')}>
            <span className="settings-row-label">备份助记词</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPage('backup-safe')}>
            <span className="settings-row-label">备份量子金库助记词</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-crash" onClick={() => setCrash(true)}>
            测试崩溃上报
          </button>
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

        {devOpen ? (
          <div className="settings-group">
            <div className="settings-group-title">开发者</div>
            <label className="settings-row">
              <span className="settings-row-label">开发者开关</span>
              <input
                className="settings-switch"
                type="checkbox"
                checked={devOn}
                onChange={e => {
                  const v = e.target.checked
                  setDevOn(v)
                  saveDevOn(v)
                }}
              />
            </label>
            <label className="settings-row">
              <span className="settings-row-label">网络</span>
              <select
                className="settings-select"
                value={network}
                onChange={e => {
                  const next = e.target.value as Network
                  setNetwork(next)
                  saveNetwork(next)
                }}
              >
                <option value="mainnet">主网</option>
                <option value="testnet">测试网</option>
              </select>
            </label>
            {shownAddress ? (
              <div className="settings-row">
                <span className="settings-row-label">地址</span>
                <span className="settings-row-value" style={{ maxWidth: '62%', overflowWrap: 'anywhere', textAlign: 'right' }}>
                  {activeAddress()}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        <button
          type="button"
          className="settings-row"
          onClick={() => {
            versionTaps.current += 1
            window.clearTimeout(versionTapTimer.current)
            versionTapTimer.current = window.setTimeout(() => {
              versionTaps.current = 0
            }, 2000)
            if (versionTaps.current < 7) return
            versionTaps.current = 0
            setDevOpen(true)
            saveDevOpen(true)
          }}
        >
          <span className="settings-row-label">版本</span>
          <span className="settings-row-value">{APP_VERSION}</span>
        </button>
      </main>
    </div>
  )
}
