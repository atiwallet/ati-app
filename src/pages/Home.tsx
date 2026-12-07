import { useState } from 'react'
import {
  Search, Scan, Mail, Caret, Plus, Deposit, Buy, Send, Topup, Swap, More,
  Home as HomeIcon, Explore, Card, User, TokenCircle, TokenDiamond, TokenTriangle,
  Transfer, Quantum, Tunnel,
} from '../components/Icons'
import { Sheet, SheetOption } from '../components/Sheet'

function trunc(addr: string) {
  if (!addr || addr.length < 11) return addr || '—'
  return `${addr.slice(0, 6)}…${addr.slice(-5)}`
}

type SheetKind = 'send' | 'settle' | 'more' | 'tunnel' | null

const ACTIONS = [
  { label: '入账', Icon: Deposit, sheet: null },
  { label: '兑换', Icon: Swap, sheet: 'settle' as const },
  { label: '买入', Icon: Buy, sheet: null },
  { label: '发送', Icon: Send, sheet: 'send' as const },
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

  const close = () => setSheet(null)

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
            <span className="icon-hit" aria-hidden><Mail size={20} /></span>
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
          <span className="quiet">未连接</span>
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
          {ACTIONS.map(({ label, Icon, sheet: target }) => (
            <button
              type="button"
              className="action"
              key={label}
              onClick={
                target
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

      <nav className="bottombar">
        <button type="button" className="tab active">
          <HomeIcon size={22} />
          <span>主页</span>
        </button>
        <button type="button" className="tab">
          <Explore size={22} />
          <span>探索</span>
        </button>
        <button type="button" className="tab tab-mid">
          <span className="ati-orb">ATI</span>
        </button>
        <button type="button" className="tab">
          <Card size={22} />
          <span>Card</span>
        </button>
        <button type="button" className="tab">
          <User size={22} />
          <span>我的</span>
        </button>
      </nav>

      <Sheet open={sheet === 'send'} onClose={close} label="发送">
        <div className="sheet-title">发送</div>
        <div className="sheet-options">
          <SheetOption
            icon={<Transfer size={24} stroke="var(--gold)" />}
            title="普通转账"
            desc="向链上地址发送资产"
            onClick={close}
          />
          <SheetOption
            icon={<Quantum size={24} stroke="var(--gold)" />}
            title="量子支票"
            desc="签发加密支票完成支付"
            onClick={close}
          />
        </div>
      </Sheet>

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
        <div className="sheet-options">
          <SheetOption
            icon={<Tunnel size={24} stroke="var(--gold)" />}
            title="量子隧道"
            desc="打开跨域资产通道"
            onClick={() => setSheet('tunnel')}
          />
        </div>
      </Sheet>

      <Sheet open={sheet === 'tunnel'} onClose={close} label="量子隧道">
        <div className="sheet-title">量子隧道</div>
        <div className="sheet-options">
          <SheetOption
            icon={<Tunnel size={24} stroke="var(--gold)" />}
            title="建立隧道"
            desc="创建加密跨域通道"
            onClick={close}
          />
          <SheetOption
            icon={<Quantum size={24} stroke="var(--gold)" />}
            title="通道状态"
            desc="查看活跃隧道与额度"
            onClick={close}
          />
        </div>
      </Sheet>
    </div>
  )
}
