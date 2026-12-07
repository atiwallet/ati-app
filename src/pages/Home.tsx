import { useState } from 'react'
import {
  Search, Scan, Mail, Caret, Plus, Deposit, Pump, Send, Topup, Swap, More,
  Share, Dots, Close,
  Home as HomeIcon, Explore, Card, User, TokenCircle, TokenDiamond, TokenTriangle,
} from '../components/Icons'
import { Sheet } from '../components/Sheet'
import { clearSafe } from '../lib/safe'
import { loadTunnelVisible } from '../lib/ui'
import { formatFiatApprox, loadFiat, type Fiat } from '../lib/fiat'
import Transfer from './Transfer'
import SafeGate from './SafeGate'
import Safe from './Safe'
import SafeReceive from './SafeReceive'
import Checks from './Checks'
import Settings from './Settings'

type SheetKind = 'settle' | 'more' | null
type View = 'home' | 'transfer' | 'safe-gate' | 'safe' | 'safe-receive' | 'checks' | 'settings'

const ACTIONS = [
  { label: '入账', Icon: Deposit, sheet: null },
  { label: '加油站', Icon: Pump, sheet: null },
  { label: '发送', Icon: Send, sheet: null, nav: 'transfer' as const, accent: true },
  { label: '充值', Icon: Topup, sheet: null },
  { label: '兑换', Icon: Swap, sheet: 'settle' as const },
  { label: '更多', Icon: More, sheet: 'more' as const },
] as const

const TOKENS = [
  { name: 'USDT', sub: '泰达币', bal: '0.00', Icon: TokenCircle },
  { name: 'BTC', sub: '比特币', bal: '0.00', Icon: TokenDiamond },
  { name: 'ETH', sub: '以太坊', bal: '0.00', Icon: TokenTriangle },
] as const

const BALANCE_USDT = 0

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

export default function Home({ address: _address }: { address: string }) {
  const [sheet, setSheet] = useState<SheetKind>(null)
  const [settleTab, setSettleTab] = useState<'swap' | 'bridge'>('swap')
  const [view, setView] = useState<View>('home')
  const [transferBack, setTransferBack] = useState<'home' | 'safe'>('home')
  const [tunnelVisible, setTunnelVisible] = useState(() => loadTunnelVisible())
  const [fiat, setFiat] = useState<Fiat>(() => loadFiat())
  const [balVisible, setBalVisible] = useState(true)

  const close = () => setSheet(null)

  const leaveSafe = () => {
    clearSafe()
    setView('home')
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
        fiat={fiat}
        onFiatChange={setFiat}
      />
    )
  }

  return (
    <div className="home">
      <header className="topbar">
        <div className="chrome-row">
          <button type="button" className="chrome-btn" aria-label="返回">
            <Close size={20} stroke="#000" strokeWidth={1.75} />
          </button>
          <span className="chrome-spacer" aria-hidden />
          <button type="button" className="chrome-btn" aria-label="分享">
            <Share size={20} stroke="#000" strokeWidth={1.75} />
          </button>
          <button type="button" className="chrome-btn" aria-label="更多">
            <Dots size={20} stroke="#000" />
          </button>
        </div>
        <div className="brand-row">
          <div className="brand">
            <span className="gold-fill gold-fill--brand" aria-hidden />
            <span className="brand-ati">ATI</span>
            <span className="brand-rule" aria-hidden />
            <span className="brand-sub">WELLAT</span>
          </div>
          <div className="brand-icons">
            <span className="icon-hit" aria-hidden><Search size={20} stroke="#C9A96A" /></span>
            <span className="icon-hit" aria-hidden><Scan size={20} stroke="#C9A96A" /></span>
            <span className="icon-hit" aria-hidden><Mail size={20} stroke="#C9A96A" /></span>
          </div>
        </div>
      </header>

      <main className="scroll">
        <div className="wallet-row">
          <button type="button" className="wallet-name">
            钱包 Ati 1
            <Caret size={12} />
          </button>
        </div>

        <button
          type="button"
          className="bal-label"
          onClick={() => setBalVisible(v => !v)}
          aria-label={balVisible ? '隐藏余额' : '显示余额'}
        >
          <span>可用余额</span>
          <Eye open={balVisible} />
        </button>

        <div className="balance-value">
          <span className="amount" lang="en">
            {balVisible ? (
              <>
                <span>0</span>
                <span>.</span>
                <span>0</span>
                <span>0</span>
              </>
            ) : (
              '••••'
            )}
          </span>
          {balVisible ? <span className="unit">USDT</span> : null}
        </div>
        {balVisible ? (
          <div className="fiat-line">{formatFiatApprox(BALANCE_USDT, fiat)}</div>
        ) : null}

        <div className="actions">
          {ACTIONS.map(({ label, Icon, sheet: target, ...rest }) => (
            <button
              type="button"
              className={`action${'accent' in rest && rest.accent ? ' is-accent' : ''}`}
              key={label}
              onClick={
                'nav' in rest && rest.nav
                  ? () => {
                      setTransferBack('home')
                      setView(rest.nav)
                    }
                  : target
                    ? () => {
                        if (target === 'settle') setSettleTab('swap')
                        setSheet(target)
                      }
                    : undefined
              }
            >
              {'accent' in rest && rest.accent ? (
                <span className="gold-fill gold-fill--send" aria-hidden />
              ) : (
                <Icon size={28} strokeWidth={2} stroke="#EDEAE4" />
              )}
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="token-head">
          <span>代币</span>
          <button type="button" className="plus" aria-label="添加">
            <Plus size={20} />
          </button>
        </div>

        <div className="tokens">
          {TOKENS.map(({ name, sub, bal, Icon }) => (
            <div className="token" key={name}>
              <span className="token-ico"><Icon size={36} stroke="var(--gold)" /></span>
              <span className="token-copy">
                <span className="token-name">{name}</span>
                <span className="token-sub">{sub}</span>
              </span>
              <span className="token-amt">{balVisible ? bal : '••••'}</span>
            </div>
          ))}
        </div>
      </main>

      <nav className={`bottombar${tunnelVisible ? '' : ' no-orb'}`}>
        <button type="button" className="tab active">
          <HomeIcon size={22} />
          <span>主页</span>
        </button>
        <button type="button" className="tab">
          <Explore size={22} />
          <span>探索</span>
        </button>
        {tunnelVisible ? (
          <button
            type="button"
            className="tab tab-mid"
            onClick={() => setView('safe-gate')}
            aria-label="量子隧道"
          >
            <span className="ati-orb">ATI</span>
          </button>
        ) : null}
        <button type="button" className="tab">
          <Card size={22} />
          <span>Card</span>
        </button>
        <button type="button" className="tab" onClick={() => setView('settings')}>
          <User size={22} />
          <span>我的</span>
        </button>
      </nav>

      <Sheet open={sheet === 'settle'} onClose={close} label="兑换">
        <div className="sheet-title">兑换</div>
        <div className="sheet-tabs" role="tablist" aria-label="兑换方式">
          <button
            type="button"
            role="tab"
            className={`sheet-tab${settleTab === 'swap' ? ' is-active' : ''}`}
            aria-selected={settleTab === 'swap'}
            onClick={() => setSettleTab('swap')}
          >
            兑换
          </button>
          <button
            type="button"
            role="tab"
            className={`sheet-tab${settleTab === 'bridge' ? ' is-active' : ''}`}
            aria-selected={settleTab === 'bridge'}
            onClick={() => setSettleTab('bridge')}
          >
            跨链
          </button>
        </div>
        <div className="sheet-panel-copy" role="tabpanel">
          {settleTab === 'swap'
            ? '在同链资产之间兑换，即时交割。'
            : '跨链桥接资产，完成后自动入账。'}
        </div>
      </Sheet>

      <Sheet open={sheet === 'more'} onClose={close} label="更多">
        <div className="sheet-title">更多</div>
        <p className="sheet-panel-copy">更多功能即将开放</p>
      </Sheet>
    </div>
  )
}
