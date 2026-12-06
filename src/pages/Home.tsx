import { useState } from 'react'
import {
  Search, Scan, Mail, Caret, Plus, Deposit, Buy, Send, Topup, Swap, More, Pump,
  Home as HomeIcon, Explore, Card, User, TokenCircle, TokenDiamond, TokenTriangle,
} from '../components/Icons'

function trunc(addr: string) {
  if (!addr || addr.length < 11) return addr || '—'
  return `${addr.slice(0, 6)}…${addr.slice(-5)}`
}

const ACTIONS = [
  { label: '入账', Icon: Deposit },
  { label: '兑换', Icon: Swap },
  { label: '买入', Icon: Buy },
  { label: '发送', Icon: Send },
  { label: '充值', Icon: Topup },
  { label: '更多', Icon: More },
] as const

const MORE_ITEMS = [
  { label: '加油站', Icon: Pump },
] as const

const TOKENS = [
  { name: 'USDT', sub: '泰达币', bal: '0.00', Icon: TokenCircle },
  { name: 'BTC', sub: '比特币', bal: '0.00', Icon: TokenDiamond },
  { name: 'ETH', sub: '以太坊', bal: '0.00', Icon: TokenTriangle },
] as const

export default function Home({ address }: { address: string }) {
  const [copied, setCopied] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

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
          {ACTIONS.map(({ label, Icon }) => (
            <button
              type="button"
              className="action"
              key={label}
              onClick={label === '更多' ? () => setMoreOpen(true) : undefined}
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

      {moreOpen ? (
        <div className="more-sheet">
          <button
            type="button"
            className="more-backdrop"
            aria-label="关闭"
            onClick={() => setMoreOpen(false)}
          />
          <div className="more-panel" role="dialog" aria-modal="true" aria-label="更多">
            <div className="more-title">更多</div>
            <div className="more-list">
              {MORE_ITEMS.map(({ label, Icon }) => (
                <button type="button" className="more-item" key={label}>
                  <Icon size={24} stroke="var(--gold)" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
