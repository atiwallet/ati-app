import { Quantum, Tunnel as TunnelIcon } from '../components/Icons'

type Props = {
  onBack: () => void
  onSafe: () => void
  onChecks: () => void
}

export default function Tunnel({ onBack, onSafe, onChecks }: Props) {
  return (
    <div className="subpage">
      <header className="sub-top">
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">量子隧道</h1>
      </header>
      <main className="sub-body">
        <div className="tunnel-list">
          <button type="button" className="tunnel-row" onClick={onSafe}>
            <span className="tunnel-row-ico">
              <TunnelIcon size={24} stroke="var(--gold)" />
            </span>
            <span className="tunnel-row-copy">
              <span className="tunnel-row-title">量子安全</span>
              <span className="tunnel-row-desc">独立金库 · 与主库隔离</span>
            </span>
          </button>
          <button type="button" className="tunnel-row" onClick={onChecks}>
            <span className="tunnel-row-ico">
              <Quantum size={24} stroke="var(--gold)" />
            </span>
            <span className="tunnel-row-copy">
              <span className="tunnel-row-title">量子支票</span>
              <span className="tunnel-row-desc">签发加密支票完成支付</span>
            </span>
          </button>
        </div>
      </main>
    </div>
  )
}
