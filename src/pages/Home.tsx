import { useState } from 'react'
import {
  Search, Scan, Mail, Caret, Plus, Deposit, Pump, Send, Topup, Swap, More,
  Home as HomeIcon, Explore, Card, User, TokenCircle, TokenDiamond, TokenTriangle,
} from '../components/Icons'
import { Sheet } from '../components/Sheet'
import { clearSafe } from '../lib/safe'
import { loadTunnelVisible } from '../lib/ui'
import Transfer from './Transfer'
import SafeGate from './SafeGate'
import Safe from './Safe'
import SafeReceive from './SafeReceive'
import Checks from './Checks'
import Settings from './Settings'

function trunc(addr: string) {
  if (!addr || addr.length < 11) return addr || '—'
  return `${addr.slice(0, 6)}…${addr.slice(-5)}`
}

type SheetKind = 'settle' | 'more' | null
type View = 'home' | 'transfer' | 'safe-gate' | 'safe' | 'safe-receive' | 'checks' | 'settings'

const ACTIONS = [
  { label: '接收', Icon: Deposit, sheet: null },
  { label: 'Gas', Icon: Pump, sheet: null },
  { label: '发送', Icon: Send, sheet: null, nav: 'transfer' as const },
  { label: '交割', Icon: Swap, sheet: 'settle' as const },
  { label: '充值', Icon: Topup, sheet: null },
  { label: '更多', Icon: More, sheet: 'more' as const },
] as const

const TOKENS = [
  { name: 'USDT', sub: '泰达币', bal: '0.00', Icon: TokenCircle },
  { name: 'BTC', sub: '比特币', bal: '0.00', Icon: TokenDiamond },
  { name: 'ETH', sub: '以太坊', bal: '0.00', Icon: TokenTriangle },
] as const

export default function Home({ address }: { address: string }) {
  const [copied, setCopied] = useState(false)
  const [sheet, setSheet] = useState<SheetKind>(null)
  const [settleTab, setSettleTab] = useState<'swap' | 'bridge'>('swap')
  const [view, setView] = useState<View>('home')
  const [transferBack, setTransferBack] = useState<'home' | 'safe'>('home')
  const [tunnelVisible, setTunnelVisible] = useState(() => loadTunnelVisible())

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
        onBack={() => setView('home')}
        tunnelVisible={tunnelVisible}
        onTunnelVisible={setTunnelVisible}
      />
    )
  }

  return (
    <div className="home">
      <header className="topbar">
        <div className="brand-row">
          <div className="brand">
            <img src="/icon-a.svg" alt="" width={24} height={24} />
            <span className="brand-ati">ATI</span>
            <span className="brand-rule" aria-hidden />
            <span className="brand-sub">WELLAT</span>
          </div>
          <div className="brand-icons">
            <span className="icon-hit" aria-hidden><Search size={20} /></span>
            <span className="icon-hit" aria-hidden><Scan size={20} /></span>
            <span className="icon-hit" aria-hidden><Mail size={20} stroke="var(--gold2)" /></span>
          </div>
        </div>
      </header>

      <main className="scroll">
        <div className="wallet-row">
          <div className="wallet-left">
            <span className="quiet">钱包</span>
            <span className="wallet-name">
              Ati 1
              <Caret size={12} />
            </span>
          </div>
        </div>

        <div className="balance-value">
          <span className="amount">0.00</span>
          <span className="unit">USDT</span>
        </div>

        <button
          type="button"
          className="addr-chip"
          onClick={async () => {
            if (!address) return
            try {
              await navigator.clipboard.writeText(address)
              setCopied(true)
              setTimeout(() => setCopied(false), 1200)
            } catch { /* ignore */ }
          }}
        >
          {copied ? '已复制' : trunc(address)}
        </button>

        <div className="actions">
          {ACTIONS.map(({ label, Icon, sheet: target, ...rest }) => (
            <button
              type="button"
              className="action"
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
              <Icon size={28} stroke="var(--gold)" />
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
              <span className="token-amt">{bal}</span>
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

      <Sheet open={sheet === 'settle'} onClose={close} label="交割">
        <div className="sheet-title">交割</div>
        <div className="sheet-tabs" role="tablist" aria-label="交割方式">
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
