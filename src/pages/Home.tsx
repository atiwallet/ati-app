import { lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Search, Scan, ShareNodes, Caret, Plus, Deposit, Pump, Send, Topup, Swap, More,
  Home as HomeIcon, User, TokenCircle, TokenDiamond, TokenTriangle,
} from '../components/Icons'
import { Sheet } from '../components/Sheet'
import { clearSafe, isSafeUnlocked } from '../lib/safe'
import {
  loadTunnelOrbStyle,
  loadTunnelVisible,
  saveTunnelOrbStyle,
  type TunnelOrbStyle,
} from '../lib/ui'
import { formatFiatApprox, loadFiat, type Fiat } from '../lib/fiat'
import { activeAddress, loadNetwork } from '../lib/chain'
import { fetchHomeBalances, portfolioUsd, type BalanceSnapshot } from '../lib/balance'
const Transfer = lazy(() => import('./Transfer'))
import Receive from './Receive'
const SafeGate = lazy(() => import('./SafeGate'))
const Safe = lazy(() => import('./Safe'))
const SafeReceive = lazy(() => import('./SafeReceive'))
const Checks = lazy(() => import('./Checks'))
import Settings from './Settings'
import Profile from './Profile'
import Messages from './Messages'
const DappBrowser = lazy(() => import('./DappBrowser'))
import AccountPickerSheet from '../components/AccountPickerSheet'
const Subscribe = lazy(() => import('./Subscribe'))
const VaultList = lazy(() => import('./VaultList'))
import PullRefresh from '../components/PullRefresh'
import { canUseEvmAccounts, accountDisplayName, readActiveEvmIndex } from '../lib/evmAccounts'
import SecurityBanner from '../components/SecurityBanner'
import { useI18n } from '../components/I18nProvider'
import { getActiveVaultKind } from '../lib/session'
import { load } from '../lib/store'
import { vaultIsWatch, type Vault } from '../lib/vault'
import { readRpcMismatchDemoFlag, verifyDualRpcReads } from '../lib/dualRpc'

type SheetKind = 'settle' | null
type View =
  | 'home'
  | 'receive'
  | 'transfer'
  | 'safe-gate'
  | 'safe'
  | 'safe-receive'
  | 'checks'
  | 'settings'
  | 'profile'
  | 'messages'
  | 'dapp'
  | 'subscribe'
  | 'robbery-decoy'

const ACTIONS = [
  { key: 'gasStation', Icon: Pump },
  { key: 'topup', Icon: Topup },
  { key: 'swap', Icon: Swap },
  { key: 'more', Icon: More },
] as const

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

function tokenFiat(field: 'usdt' | 'btc' | 'eth', balances: BalanceSnapshot, fiat: Fiat) {
  if (field === 'usdt') return formatFiatApprox(balances.usdtAmount, fiat)
  if (field === 'eth') {
    if (balances.ethAmount === 0) return formatFiatApprox(0, fiat)
    if (balances.ethUsd != null) return formatFiatApprox(balances.ethAmount * balances.ethUsd, fiat)
  }
  if (field === 'btc' && balances.btcAmount === 0) return formatFiatApprox(0, fiat)
  return ''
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

export default function Home({
  address,
  onEvmAddressChange,
  onLock,
}: {
  address: string
  onEvmAddressChange: (next: string) => void
  onLock: () => void
}) {
  const { t } = useI18n()
  const [sheet, setSheet] = useState<SheetKind>(null)
  const [accountPickerOpen, setAccountPickerOpen] = useState(false)
  const [accountLabelTick, setAccountLabelTick] = useState(0)
  const [settleTab, setSettleTab] = useState<'swap' | 'bridge'>('swap')
  const [view, setView] = useState<View>(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('poison') === '1') return 'transfer'
    if (params.get('dappUnknown') === '1' || params.get('dappKnown') === '1') return 'dapp'
    return 'home'
  })
  const [transferBack, setTransferBack] = useState<'home' | 'safe'>('home')
  const [settingsBack, setSettingsBack] = useState<'home' | 'profile'>('home')
  const [watchSendBlocked, setWatchSendBlocked] = useState(false)
  const watchOnly = vaultIsWatch(load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as Vault | null)
  const [lazyReady, setLazyReady] = useState({
    transfer: false,
    safeGate: false,
    safe: false,
    dapp: false,
    subscribe: false,
    vaultList: false,
    safeReceive: false,
    checks: false,
  })
  const [tunnelVisible, setTunnelVisible] = useState(() => loadTunnelVisible())
  const [tunnelOrbStyle, setTunnelOrbStyle] = useState<TunnelOrbStyle>(() => loadTunnelOrbStyle())
  const orbLongPressTimer = useRef<number | null>(null)
  const orbLongPressFired = useRef(false)
  const [fiat, setFiat] = useState<Fiat>(() => loadFiat())
  const [balVisible, setBalVisible] = useState(true)
  const [balances, setBalances] = useState<BalanceSnapshot>(EMPTY_BALANCES)
  const [balanceOffline, setBalanceOffline] = useState(false)
  const [rpcWarning, setRpcWarning] = useState<string | null>(null)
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
      const vault = load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as Vault | null
      if (vaultIsWatch(vault) && vault?.watchKind !== 'evm') {
        if (id === requestId.current) {
          setBalances(EMPTY_BALANCES)
          setBalanceOffline(false)
        }
        return
      }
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

  useEffect(() => () => {
    if (orbLongPressTimer.current != null) window.clearTimeout(orbLongPressTimer.current)
  }, [])

  useEffect(() => {
    if (view !== 'home') return
    if (loadNetwork() !== networkRef.current) setBalances(EMPTY_BALANCES)
    void refreshBalances()
  }, [view, refreshBalances])

  useEffect(() => {
    const mark = (key: keyof typeof lazyReady) => {
      setLazyReady(prev => (prev[key] ? prev : { ...prev, [key]: true }))
    }
    void import('./Transfer').then(() => mark('transfer'))
    void import('./SafeGate').then(() => mark('safeGate'))
    void import('./Safe').then(() => mark('safe'))
    void import('./DappBrowser').then(() => mark('dapp'))
    void import('./Subscribe').then(() => mark('subscribe'))
    void import('./VaultList').then(() => mark('vaultList'))
    void import('./SafeReceive').then(() => mark('safeReceive'))
    void import('./Checks').then(() => mark('checks'))
  }, [])

  useEffect(() => {
    let cancelled = false
    const vault = load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as Vault | null
    if (vaultIsWatch(vault) && vault?.watchKind !== 'evm') {
      setRpcWarning(null)
      return
    }
    void verifyDualRpcReads(activeAddress(address), {
      forceMismatch: readRpcMismatchDemoFlag(),
    }).then(result => {
      if (!cancelled) setRpcWarning(result.warning)
    }).catch(() => {
      if (!cancelled) setRpcWarning(null)
    })
    return () => {
      cancelled = true
    }
  }, [address])

  useEffect(() => {
    void refreshBalances()
    const timer = window.setInterval(() => {
      if (loadNetwork() !== networkRef.current) {
        setBalances(EMPTY_BALANCES)
      }
      void refreshBalances()
    }, 15000)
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

  const openSafeTunnel = () => {
    setView(isSafeUnlocked() ? 'safe' : 'safe-gate')
  }

  const lazyPending =
    (view === 'dapp' && !lazyReady.dapp)
    || (view === 'transfer' && !lazyReady.transfer)
    || (view === 'safe-gate' && !lazyReady.safeGate)
    || (view === 'safe' && !lazyReady.safe)
    || (view === 'safe-receive' && !lazyReady.safeReceive)
    || (view === 'checks' && !lazyReady.checks)
    || (view === 'subscribe' && !lazyReady.subscribe)
    || (view === 'robbery-decoy' && !lazyReady.vaultList)

  const [heldView, setHeldView] = useState(view)
  useEffect(() => {
    if (!lazyPending) setHeldView(view)
  }, [lazyPending, view])
  const shown = lazyPending ? heldView : view

  let page: ReactNode = null
  if (shown === 'dapp') {
    page = <DappBrowser onBack={() => setView('home')} />
  } else if (shown === 'receive') {
    page = <Receive onBack={() => setView('home')} />
  } else if (shown === 'transfer') {
    page = <Transfer vault={transferBack === 'safe'} onBack={() => setView(transferBack)} />
  } else if (shown === 'safe-gate') {
    page = (
      <SafeGate
        onBack={() => setView('home')}
        onUnlock={() => setView('safe')}
      />
    )
  } else if (shown === 'safe') {
    page = (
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
  } else if (shown === 'safe-receive') {
    page = <SafeReceive onBack={() => setView('safe')} />
  } else if (shown === 'checks') {
    page = <Checks onBack={() => setView('safe')} />
  } else if (shown === 'settings') {
    page = (
      <Settings
        onBack={() => {
          setFiat(loadFiat())
          setView(settingsBack)
        }}
        tunnelVisible={tunnelVisible}
        onTunnelVisible={setTunnelVisible}
        onEnterSafe={openSafeTunnel}
        onSubscribe={() => setView('subscribe')}
        onRobberyAdd={() => setView('robbery-decoy')}
        onOpenMessages={() => setView('messages')}
        fiat={fiat}
        onFiatChange={setFiat}
      />
    )
  } else if (shown === 'profile') {
    page = (
      <Profile
        balances={balances}
        fiat={fiat}
        balVisible={balVisible}
        onHome={() => setView('home')}
        onBrowse={() => setView('dapp')}
        onAccount={() => {
          if (canUseEvmAccounts()) setAccountPickerOpen(true)
          else {
            setSettingsBack('profile')
            setView('settings')
          }
        }}
        onTunnel={openSafeTunnel}
        onCard={() => setView('profile')}
        onExplore={() => setView('dapp')}
        onSettings={() => {
          setSettingsBack('profile')
          setView('settings')
        }}
        onHelp={() => {
          setSettingsBack('profile')
          setView('messages')
        }}
        onLogout={onLock}
        onOrb={openSafeTunnel}
      />
    )
  } else if (shown === 'messages') {
    page = <Messages onBack={() => setView(settingsBack === 'profile' ? 'profile' : 'settings')} />
  } else if (shown === 'subscribe') {
    page = <Subscribe onBack={() => setView('home')} />
  } else if (shown === 'robbery-decoy') {
    page = <VaultList onBack={() => setView('settings')} />
  }

  const openAction = (label: string) => {
    if (label === t('receive')) {
      setView('receive')
      return
    }
    if (label === t('send')) {
      const vault = load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as Vault | null
      if (vaultIsWatch(vault)) {
        setWatchSendBlocked(true)
        return
      }
      setTransferBack('home')
      setView('transfer')
      return
    }
    if (label === t('swap')) {
      const vault = load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as Vault | null
      if (vaultIsWatch(vault)) {
        setWatchSendBlocked(true)
        return
      }
      setSettleTab('swap')
      setSheet('settle')
      return
    }
    if (label === t('more')) {
      setSettingsBack('home')
      setView('settings')
    }
  }

  const clearOrbLongPress = () => {
    if (orbLongPressTimer.current != null) {
      window.clearTimeout(orbLongPressTimer.current)
      orbLongPressTimer.current = null
    }
  }

  const startOrbLongPress = () => {
    clearOrbLongPress()
    orbLongPressFired.current = false
    orbLongPressTimer.current = window.setTimeout(() => {
      orbLongPressTimer.current = null
      orbLongPressFired.current = true
      setTunnelOrbStyle(prev => {
        const next: TunnelOrbStyle = prev === 'ati' ? 'badger' : 'ati'
        saveTunnelOrbStyle(next)
        return next
      })
    }, 5000)
  }

  const onOrbClick = () => {
    if (orbLongPressFired.current) {
      orbLongPressFired.current = false
      return
    }
    openSafeTunnel()
  }

  return (
    <>
    <div className="home" hidden={shown !== 'home'}>
      {rpcWarning ? (
        <SecurityBanner
          tone="yellow"
          text={rpcWarning}
          testId="rpc-mismatch-banner"
          onDismiss={() => setRpcWarning(null)}
        />
      ) : null}
      {watchSendBlocked ? (
        <SecurityBanner
          tone="yellow"
          text={t('watchCannotSend')}
          testId="watch-send-banner"
          onDismiss={() => setWatchSendBlocked(false)}
        />
      ) : null}
      <header className="topbar">
        <div className="brand-row">
          <div className="brand">
            <span className="brand-word">ATI | WELLAT</span>
          </div>
          <div className="brand-icons">
            <span className="icon-hit is-gold" aria-hidden><Search size={20} stroke="currentColor" /></span>
            <span className="icon-hit is-gold" aria-hidden><Scan size={20} stroke="currentColor" /></span>
            <button
              type="button"
              className="icon-hit is-gold"
              aria-label={t('share')}
              onClick={() => {
                const payload = { title: 'ATI Wallet', url: window.location.origin }
                if (navigator.share) void navigator.share(payload).catch(() => {})
              }}
            >
              <ShareNodes size={20} stroke="currentColor" />
            </button>
          </div>
        </div>
      </header>

      <PullRefresh
        top={78}
        onRefresh={() => {
          setFiat(loadFiat())
          setTunnelVisible(loadTunnelVisible())
          setTunnelOrbStyle(loadTunnelOrbStyle())
          return refreshBalances()
        }}
      />
      <main className="scroll">
        <button
          type="button"
          className="wallet-name wallet-name-home"
          onClick={() => {
            if (canUseEvmAccounts()) setAccountPickerOpen(true)
          }}
          aria-expanded={accountPickerOpen}
          aria-haspopup={canUseEvmAccounts() ? 'listbox' : undefined}
        >
          <span className="wallet-kind">{t('wallet')}</span>
          <span key={accountLabelTick}>
            {canUseEvmAccounts() ? accountDisplayName(readActiveEvmIndex()) : 'Ati 1'}
          </span>
          {getActiveVaultKind() === 'decoy' ? <span className="decoy-badge">{t('decoyBadge')}</span> : null}
          {watchOnly ? <span className="decoy-badge">{t('watchWalletBadge')}</span> : null}
          {canUseEvmAccounts() ? <Caret size={12} /> : null}
        </button>
        <div className="balance-block">
          <div className="balance-main">
            <div className="balance-value">
              <span className="amount" lang="en" data-balance-usdt={balances.usdt}>
                {balVisible ? (
                  balances.usdt.split('').map((ch, index) => <span key={`${ch}-${index}`}>{ch}</span>)
                ) : (
                  '••••'
                )}
              </span>
            </div>
            {balVisible ? (
              <button
                type="button"
                className="fiat-line fiat-eye"
                onClick={() => setBalVisible(v => !v)}
                aria-label={t('hideBalance')}
              >
                <span>{formatFiatApprox(portfolioUsd(balances) ?? 0, fiat)}</span>
                <Eye open={balVisible} />
              </button>
            ) : (
              <button
                type="button"
                className="fiat-line fiat-eye"
                onClick={() => setBalVisible(true)}
                aria-label={t('showBalance')}
              >
                <Eye open={false} />
              </button>
            )}
            {balanceOffline ? (
              <button type="button" className="balance-refresh" onClick={() => { void refreshBalances() }}>
                {t('refresh')}
              </button>
            ) : null}
          </div>
          <div className="balance-actions">
            <button
              type="button"
              className="balance-round"
              onClick={() => openAction(t('receive'))}
              aria-label={t('receive')}
            >
              <span className="balance-round-icon">
                <Deposit size={24} stroke="currentColor" />
              </span>
              <span>{t('receive')}</span>
            </button>
            <button
              type="button"
              className="balance-round"
              onClick={() => openAction(t('send'))}
              aria-label={t('send')}
            >
              <span className="balance-round-icon">
                <Send size={24} stroke="currentColor" />
              </span>
              <span>{t('send')}</span>
            </button>
          </div>
        </div>

        <div className="actions">
          {ACTIONS.map(({ key, Icon, ...rest }) => {
            const label = t(key)
            const accent = 'accent' in rest && rest.accent
            return (
              <button
                type="button"
                className={`action${accent ? ' is-accent' : ''}`}
                key={key}
                onClick={() => openAction(label)}
              >
                <Icon size={26} strokeWidth={1.7} stroke="currentColor" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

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
                <span>{balVisible ? balances[field] : '••••'}</span>
                {balVisible ? <span className="token-fiat">{tokenFiat(field, balances, fiat)}</span> : null}
              </span>
            </div>
          ))}
        </div>
      </main>

      <nav className="bottombar is-wellat">
        <button type="button" className="tab active">
          <HomeIcon size={22} filled stroke="currentColor" />
          <span>{t('home')}</span>
        </button>
        <button
          type="button"
          className="tab tab-mid"
          onPointerDown={startOrbLongPress}
          onPointerUp={clearOrbLongPress}
          onPointerCancel={clearOrbLongPress}
          onPointerLeave={clearOrbLongPress}
          onClick={onOrbClick}
          aria-label={t('quantumTunnel')}
          data-tunnel-orb={tunnelOrbStyle}
        >
          <img className="wellat-orb" src="/logo_smirk_color.png" alt="" />
        </button>
        <button type="button" className="tab" onClick={() => setView('profile')}>
          <User size={22} />
          <span>{t('profile')}</span>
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

    </div>
    {page}
    <AccountPickerSheet
      open={accountPickerOpen}
      onClose={() => {
        setAccountPickerOpen(false)
        setAccountLabelTick(t => t + 1)
      }}
      onSwitched={next => {
        setBalances(EMPTY_BALANCES)
        onEvmAddressChange(next)
        void refreshBalances()
      }}
    />
    </>
  )
}
