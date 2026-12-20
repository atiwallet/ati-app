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
  applyTheme,
  loadTheme,
  saveTheme,
  saveTunnelVisible,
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
  onEnterSafe: () => void
  fiat: Fiat
  onFiatChange: (fiat: Fiat) => void
}

type Page = 'settings' | 'fiat' | 'backup-main' | 'security' | 'hide-tunnel'

const THEME_OPTS: { value: ThemeMode; label: string }[] = [
  { value: 'dark', label: '深色' },
  { value: 'light', label: '米白' },
  { value: 'gray', label: '深灰色' },
  { value: 'blush', label: '粉白色' },
  { value: 'system', label: '跟随系统' },
]

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="sub-back" onClick={onClick} aria-label="返回">
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

export default function Settings({
  onBack,
  tunnelVisible,
  onTunnelVisible,
  onEnterSafe,
  fiat,
  onFiatChange,
}: Props) {
  const [hidden, setHidden] = useState(!tunnelVisible)
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme())
  const [page, setPage] = useState<Page>('settings')
  const [crash, setCrash] = useState(false)
  const [devOpen, setDevOpen] = useState(() => loadDevOpen())
  const [devOn, setDevOn] = useState(() => loadDevOn())
  const [network, setNetwork] = useState<Network>(() => loadNetwork())
  const versionTaps = useRef(0)
  const versionTapTimer = useRef<number>(0)
  const shownAddress = activeAddress()

  if (crash) throw new Error('test_crash')

  if (page === 'backup-main') {
    return (
      <VaultBackup
        kind="main"
        onBack={() => setPage('security')}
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

  if (page === 'hide-tunnel') {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <BackButton onClick={() => setPage('security')} />
          <h1 className="sub-title">隐藏量子隧道</h1>
        </header>
        <main className="sub-body settings-body">
          <label className="settings-row">
            <span className="settings-row-label">隐藏量子隧道入口</span>
            <input
              className="settings-switch"
              type="checkbox"
              checked={hidden}
              onChange={e => {
                const nextHidden = e.target.checked
                setHidden(nextHidden)
                saveTunnelVisible(!nextHidden)
                onTunnelVisible(!nextHidden)
              }}
            />
          </label>
          <p className="settings-hint">
            {hidden
              ? '量子隧道入口已从主页隐藏。可在此关闭隐藏以重新显示入口，或直接进入量子隧道，避免无法进入。'
              : '量子隧道入口显示在主页底部。开启隐藏后，仍可从本页进入量子隧道。'}
          </p>
          <button type="button" className="settings-row" onClick={onEnterSafe}>
            <span className="settings-row-label">进入量子隧道</span>
            <Caret size={14} />
          </button>
        </main>
      </div>
    )
  }

  if (page === 'security') {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <BackButton onClick={() => setPage('settings')} />
          <h1 className="sub-title">安全</h1>
        </header>
        <main className="sub-body settings-body">
          <button type="button" className="settings-row" onClick={() => setPage('backup-main')}>
            <span className="settings-row-label">备份助记词</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPage('hide-tunnel')}>
            <span className="settings-row-label">隐藏量子隧道</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-crash" onClick={() => setCrash(true)}>
            测试崩溃上报
          </button>
        </main>
      </div>
    )
  }

  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <BackButton onClick={onBack} />
        <h1 className="sub-title">设置</h1>
      </header>
      <PullRefresh
        top={56}
        onRefresh={() => {
          setHidden(!tunnelVisible)
          const nextTheme = loadTheme()
          setTheme(nextTheme)
          applyTheme(nextTheme)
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
        </div>

        <div className="settings-group">
          <div className="settings-group-title">安全</div>
          <button type="button" className="settings-row" onClick={() => setPage('security')}>
            <span className="settings-row-label">安全</span>
            <Caret size={14} />
          </button>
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
