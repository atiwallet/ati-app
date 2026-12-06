import { useState } from 'react'
import {
  Search, Scan, Mail, Caret, Plus, Deposit, Pump, Send, Topup, Swap, More,
  Home as HomeIcon, Explore, Card, User, TokenCircle, TokenDiamond, TokenTriangle,
} from '../components/Icons'

function trunc(addr: string) {
  if (!addr || addr.length < 12) return addr || '—'
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

const ACTIONS = [
  { label: '充值', Icon: Deposit },
  { label: 'Pump', Icon: Pump },
  { label: '发送', Icon: Send },
  { label: '加油', Icon: Topup },
  { label: '兑换', Icon: Swap },
  { label: '更多', Icon: More },
] as const

const TOKENS = [
  { name: 'USDT', bal: '0.00', Icon: TokenCircle },
  { name: 'ATI', bal: '0.00', Icon: TokenDiamond },
  { name: 'ETH', bal: '0.00', Icon: TokenTriangle },
] as const

export default function Home({ address }: { address: string }) {
  const [copied, setCopied] = useState(false)
  const [tab, setTab] = useState<'home' | 'explore' | 'card' | 'user'>('home')

  const copy = async () => {
    if (!address) return
    try {
      await navigator.clipboard.writeText(address)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="home">
      <header className="topbar">
        <div className="topbar-brand">
          <img src="/icon-a.svg" alt="" width={24} height={24} />
          <span className="topbar-ati">ATI</span>
          <span className="topbar-rule" aria-hidden />
          <span className="topbar-wellat">WELLAT</span>
        </div>
        <div className="topbar-icons">
          <button type="button" className="icon-btn" aria-label="搜索"><Search size={20} /></button>
          <button type="button" className="icon-btn" aria-label="扫码"><Scan size={20} /></button>
          <button type="button" className="icon-btn" aria-label="消息"><Mail size={20} /></button>
        </div>
      </header>

      <main className="home-main">
        <div className="wallet-row">
          <button type="button" className="wallet-chip">
            <span>主钱包</span>
            <Caret size={16} />
          </button>
          <button type="button" className="icon-btn" aria-label="添加"><Plus size={18} /></button>
        </div>

        <div className="balance">
          <div className="balance-num">0.00</div>
          <div className="balance-unit">USDT</div>
        </div>

        <button type="button" className="addr-chip" onClick={() => void copy()}>
          {copied ? '已复制' : trunc(address)}
        </button>

        <div className="actions">
          {ACTIONS.map(({ label, Icon }) => (
            <button type="button" className="action" key={label}>
              <span className="action-icon"><Icon size={22} stroke="var(--gold)" /></span>
              <span className="action-label">{label}</span>
            </button>
          ))}
        </div>

        <section className="tokens">
          <div className="tokens-head">资产</div>
          <ul className="token-list">
            {TOKENS.map(({ name, bal, Icon }) => (
              <li className="token-row" key={name}>
                <span className="token-mark"><Icon size={28} stroke="var(--gold)" /></span>
                <span className="token-name">{name}</span>
                <span className="token-bal">{bal}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <nav className="bottombar" aria-label="主导航">
        <button type="button" className={`nav-item${tab === 'home' ? ' is-on' : ''}`} onClick={() => setTab('home')}>
          <HomeIcon size={22} />
          <span>首页</span>
        </button>
        <button type="button" className={`nav-item${tab === 'explore' ? ' is-on' : ''}`} onClick={() => setTab('explore')}>
          <Explore size={22} />
          <span>发现</span>
        </button>
        <button type="button" className="nav-orb" aria-label="ATI">
          <img src="/icon-a.svg" alt="" width={28} height={28} />
        </button>
        <button type="button" className={`nav-item${tab === 'card' ? ' is-on' : ''}`} onClick={() => setTab('card')}>
          <Card size={22} />
          <span>卡片</span>
        </button>
        <button type="button" className={`nav-item${tab === 'user' ? ' is-on' : ''}`} onClick={() => setTab('user')}>
          <User size={22} />
          <span>我的</span>
        </button>
      </nav>
    </div>
  )
}
