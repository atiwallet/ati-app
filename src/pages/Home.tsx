import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Search, Scan, Mail, Caret, Plus, Deposit, Pump, Send, Topup, Swap, More,
  Home as HomeIcon, Explore, Card, User, TokenCircle, TokenDiamond, TokenTriangle,
} from '../components/Icons'
import { Sheet } from '../components/Sheet'
import { clearSafe } from '../lib/safe'
import { loadTunnelVisible } from '../lib/ui'
import { formatFiatApprox, loadFiat, type Fiat } from '../lib/fiat'
import { activeAddress, loadNetwork } from '../lib/chain'
import { fetchHomeBalances, portfolioUsd, type BalanceSnapshot } from '../lib/balance'
import Transfer from './Transfer'
import SafeGate from './SafeGate'
import Safe from './Safe'
import SafeReceive from './SafeReceive'
import Receive from './Receive'
import Checks from './Checks'
import Settings from './Settings'
import PullRefresh from '../components/PullRefresh'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'

type SheetKind = 'settle' | 'more' | null
type View = 'home' | 'receive' | 'transfer' | 'safe-gate' | 'safe' | 'safe-receive' | 'checks' | 'settings'

const TOKENS = [
  { name: 'USDT', subKey: 'tether', field: 'usdt', Icon: TokenCircle },
  { name: 'BTC', subKey: 'bitcoin', field: 'btc', Icon: TokenDiamond },
  { name: 'ETH', subKey: 'ethereum', field: 'eth', Icon: TokenTriangle },
] as const

const EMPTY_BALANCES: BalanceSnapshot = {
  ok: false,
  eth: '0.00',
  usdt: '0.00',
  btc: '0.00',
  ethAmount: 0,
  usdtAmount: 0,
  btcAmount: 0,
  ethUsd: null,
}

function Eye({ open }: { open: boolean }) {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden>
      {open ? (
        <>
          <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <path d="M3 4.5l17 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M9.2 9.4A3.2 3.2 0 0 0 12 15.2c.7 0 1.3-.2 1.9-.6M6.2 7.1C4 8.7 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.8 0 3.4-.5 4.7-1.2M14.2 9.1A3.2 3.2 0 0 1 17 12c0 .3 0 .5-.1.8M12 5.5c5.2 0 8.3 4.3 9.1 5.6-.3.5-1 1.5-2.1 2.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

export default function Home({ address }: { address: string }) {
  const { t } = useI18n()
  const [sheet, setSheet] = useState<SheetKind>(null)
  const [settleTab, setSettleTab] = useState<'swap' | 'bridge'>('swap')
  const [view, setView] = useState<View>('home')
  const [transferBack, setTransferBack] = useState<'home' | 'safe'>('home')
  const [tunnelVisible, setTunnelVisible] = useState(() => loadTunnelVisible())
  const [fiat, setFiat] = useState<Fiat>(() => loadFiat())
  const [balVisible, setBalVisible] = useState(true)
  const [balances, setBalances] = useState<BalanceSnapshot>(EMPTY_BALANCES)
  const [balanceOffline, setBalanceOffline] = useState(false)
  const requestId = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const networkRef = useRef(loadNetwork())

  const refreshBalances = useCallback(async () => {
    const id = ++requestId.current
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    networkRef.current = loadNetwork()
    if (navigator.onLine === false) {
      if (id === requestId.current) setBalanceOffline(true)
      return
    }
    try {
      const next = await fetchHomeBalances(activeAddress(address), controller.signal)
      if (id !== requestId.current || controller.signal.aborted) return
      if (!next.ok) {
        setBalanceOffline(true)
        return
      }
      setBalances(next)
      setBalanceOffline(false)
    } catch {
      if (id !== requestId.current || controller.signal.aborted) return
      setBalanceOffline(true)
    }
  }, [address])

  useEffect(() => {
    if (view !== 'home') return
    if (loadNetwork() !== networkRef.current) setBalances(EMPTY_BALANCES)
    void refreshBalances()
  }, [view, refreshBalances])

  useEffect(() => {
    void refreshBalances()
    const timer = window.setInterval(() => {
      if (loadNetwork() !== networkRef.current) {
        setBalances(EMPTY_BALANCES)
      }
      void refreshBalances()
    }, 10000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshBalances()
    }
    const onOnline = () => { void refreshBalances() }
    const onOffline = () => { setBalanceOffline(true) }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      requestId.current += 1
      abortRef.current?.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [refreshBalances])

  const close = () => setSheet(null)

  const leaveSafe = () => {
    clearSafe()
    setView('home')
  }

  if (view === 'receive') {
    return <Receive onBack={() => setView('home')} />
  }
  if (view === 'transfer') {
    return <Transfer onBack={() => setView(transferBack)} />
  }
  if (view === 'safe-gate') {
    return (
      <SafeGate
        onBack={() => setView('home')}
        onUnlock={() => setView('safe')}
      />
    )
  }
  if (view === 'safe') {
    return (
      <Safe
        onBack={leaveSafe}
        onReceive={() => setView('safe-receive')}
        onTransfer={() => {
          setTransferBack('safe')
          setView('transfer')
        }}
        onChecks={() => setView('checks')}
      />
    )
  }
  if (view === 'safe-receive') {
    return <SafeReceive onBack={() => setView('safe')} />
  }
  if (view === 'checks') {
    return <Checks onBack={() => setView('safe')} />
  }
  if (view === 'settings') {
    return (
      <Settings
        onBack={() => {
          setFiat(loadFiat())
          setView('home')
        }}
        tunnelVisible={tunnelVisible}
        onTunnelVisible={setTunnelVisible}
        onEnterSafe={() => setView('safe-gate')}
        fiat={fiat}
        onFiatChange={setFiat}
      />
    )
  }

  const openAction = (label: string) => {
    if (label === t('receive')) {
      setView('receive')
      return
    }
    if (label === t('send')) {
      setTransferBack('home')
      setView('transfer')
      return
    }
    if (label === t('swap')) {
      setSettleTab('swap')
      setSheet('settle')
      return
    }
    if (label === t('more')) setSheet('more')
  }

  return (
    <div className="home home-curve">
      <header className="topbar home-topbar">
        <div className="brand-row">
          <button type="button" className="wallet-pill">
            <HeaderLogo className="home-logo" />
            <span className="wallet-pill-name">ATI 1</span>
            <Caret size={12} />
          </button>
          <div className="brand-icons">
            <span className="icon-hit" aria-hidden><Search size={20} stroke="currentColor" /></span>
            <span className="icon-hit" aria-hidden><Scan size={20} stroke="currentColor" /></span>
            <span className="icon-hit" aria-hidden><Mail size={20} stroke="currentColor" /></span>
          </div>
        </div>
      </header>

      <PullRefresh
        top={78}
        onRefresh={() => {
          setFiat(loadFiat())
          setTunnelVisible(loadTunnelVisible())
          return refreshBalances()
        }}
      />
      <main className="scroll home-scroll">
        <section className="home-hero">
          <svg className="home-ribbon" viewBox="0 0 390 280" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="homeRibbonFill" x1="0.2" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="var(--home-ribbon-1)" />
                <stop offset="32%" stopColor="var(--home-ribbon-2)" />
                <stop offset="58%" stopColor="var(--home-ribbon-3)" />
                <stop offset="78%" stopColor="var(--home-ribbon-4)" />
                <stop offset="100%" stopColor="var(--home-ribbon-5)" />
              </linearGradient>
              <linearGradient id="homeRibbonSheen" x1="0" y1="0" x2="1" y2="0.2">
                <stop offset="0%" stopColor="rgba(246,231,200,0)" />
                <stop offset="50%" stopColor="var(--home-sheen)" />
                <stop offset="100%" stopColor="rgba(246,231,200,0.05)" />
              </linearGradient>
              <linearGradient id="homeSideShade" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(10,9,8,0)" />
                <stop offset="100%" stopColor="var(--home-shade)" />
              </linearGradient>
            </defs>
            <path
              fill="url(#homeRibbonFill)"
              d="M248 4C286 0 322 6 390 0V228C340 252 300 214 258 228C196 250 108 262 0 238V186C110 214 176 168 214 122C244 86 236 28 248 4Z"
            />
            <path
              fill="url(#homeRibbonSheen)"
              d="M256 12C292 4 328 10 390 6V78C328 72 292 96 262 126C238 148 240 88 256 12Z"
              opacity="0.5"
            />
            <path fill="url(#homeSideShade)" d="M292 0H390V236C358 246 324 226 292 236Z" />
            <path fill="none" stroke="var(--home-accent)" strokeWidth="1.15" d="M248 4C286 0 322 6 390 0" />
            <path fill="none" stroke="var(--home-accent)" strokeWidth="1.1" d="M0 238C108 262 196 250 258 228C300 214 340 252 390 228" />
            <path fill="none" stroke="var(--home-accent)" strokeWidth="1.15" d="M248 4C236 28 244 86 214 122C176 168 110 214 0 186" />
          </svg>

          <div className="home-balance">
            <button
              type="button"
              className="bal-label"
              onClick={() => setBalVisible(v => !v)}
              aria-label={balVisible ? t('hideBalance') : t('showBalance')}
            >
              <span>{t('availableBalance')}</span>
              <Eye open={balVisible} />
            </button>
            <div className="balance-value">
              <span className="amount" lang="en" data-balance-eth={balances.eth}>
                {balVisible ? (
                  balances.eth.split('').map((ch, index) => <span key={`${ch}-${index}`}>{ch}</span>)
                ) : (
                  '••••'
                )}
              </span>
              {balVisible ? <span className="unit">ETH</span> : null}
            </div>
            {balVisible ? (
              <div className="fiat-line">
                {portfolioUsd(balances) == null ? '≈ —' : formatFiatApprox(portfolioUsd(balances) ?? 0, fiat)}
              </div>
            ) : null}
            {balanceOffline ? (
              <button type="button" className="balance-refresh" onClick={() => { void refreshBalances() }}>
                {t('refresh')}
              </button>
            ) : null}
            <span className="home-gold-rule" aria-hidden />
          </div>

          <div className="home-side-actions">
            <button type="button" className="home-side-btn" onClick={() => openAction(t('receive'))}>
              <Deposit size={26} strokeWidth={1.7} stroke="currentColor" />
              <span>{t('receive')}</span>
            </button>
            <span className="home-side-rule" aria-hidden />
            <button type="button" className="home-side-btn" onClick={() => openAction(t('send'))}>
              <Send size={26} strokeWidth={1.7} stroke="currentColor" />
              <span>{t('send')}</span>
            </button>
          </div>
        </section>

        <div className="home-quick">
          {[
            { label: t('gasStation'), Icon: Pump },
            { label: t('topup'), Icon: Topup },
            { label: t('swap'), Icon: Swap },
            { label: t('more'), Icon: More },
          ].map(({ label, Icon }) => (
            <button
              type="button"
              className="home-quick-btn"
              key={label}
              onClick={() => openAction(label)}
            >
              <Icon size={26} strokeWidth={1.7} stroke="currentColor" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <section className="token-sheet">
          <span className="token-sheet-pill" aria-hidden />
          <div className="token-head">
            <span>{t('tokens')}</span>
            <button type="button" className="plus" aria-label={t('add')}>
              <Plus size={20} />
            </button>
          </div>
          <div className="tokens">
            {TOKENS.map(({ name, subKey, field, Icon }) => (
              <div className="token" key={name}>
                <span className="token-ico"><Icon size={36} /></span>
                <span className="token-copy">
                  <span className="token-name">{name}</span>
                  <span className="token-sub">{t(subKey)}</span>
                </span>
                <span className="token-amt">
                  {balVisible ? balances[field] : '••••'}
                  <svg className="token-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <nav className={`bottombar${tunnelVisible ? '' : ' no-orb'}`}>
        <button type="button" className="tab active">
          <HomeIcon size={22} filled stroke="currentColor" />
          <span>{t('home')}</span>
        </button>
        <button type="button" className="tab">
          <Explore size={22} />
          <span>{t('explore')}</span>
        </button>
        {tunnelVisible ? (
          <button
            type="button"
            className="tab tab-mid"
            onClick={() => setView('safe-gate')}
            aria-label={t('quantumTunnel')}
          >
            <span className="tr-mark">
              <span className="tr-mark-text">ATI</span>
              <svg className="tr-mark-swoosh" viewBox="0 0 48 10" aria-hidden>
                <path d="M3 7.2C12 2.4 22 1.6 34 4.2c4.2.9 8 2.2 11 3.4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </span>
          </button>
        ) : null}
        <button type="button" className="tab">
          <Card size={22} />
          <span>Card</span>
        </button>
        <button type="button" className="tab" onClick={() => setView('settings')}>
          <User size={22} />
          <span>{t('me')}</span>
        </button>
      </nav>

      <Sheet open={sheet === 'settle'} onClose={close} label={t('swap')}>
        <div className="sheet-title">{t('swap')}</div>
        <div className="sheet-tabs" role="tablist" aria-label={t('swap')}>
          <button
            type="button"
            role="tab"
            className={`sheet-tab${settleTab === 'swap' ? ' is-active' : ''}`}
            aria-selected={settleTab === 'swap'}
            onClick={() => setSettleTab('swap')}
          >
            {t('swap')}
          </button>
          <button
            type="button"
            role="tab"
            className={`sheet-tab${settleTab === 'bridge' ? ' is-active' : ''}`}
            aria-selected={settleTab === 'bridge'}
            onClick={() => setSettleTab('bridge')}
          >
            {t('bridge')}
          </button>
        </div>
        <div className="sheet-panel-copy" role="tabpanel">
          {settleTab === 'swap'
            ? t('swapCopy')
            : t('bridgeCopy')}
        </div>
      </Sheet>

      <Sheet open={sheet === 'more'} onClose={close} label={t('more')}>
        <div className="sheet-title">{t('more')}</div>
        <p className="sheet-panel-copy">{t('moreSoon')}</p>
      </Sheet>
    </div>
  )
}
