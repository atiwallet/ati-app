import { useState } from 'react'
import { Sheet, SheetOption } from '../components/Sheet'
import { Quantum, Transfer, TokenCircle, Caret } from '../components/Icons'

type Props = {
  onBack: () => void
  onReceive: () => void
  onTransfer: () => void
  onChecks: () => void
}

function Eye({ open }: { open: boolean }) {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden>
      {open ? (
        <>
          <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.6" />
        </>
      ) : (
        <>
          <path d="M3 4.5l17 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M9.2 9.4A3.2 3.2 0 0 0 12 15.2c.7 0 1.3-.2 1.9-.6M6.2 7.1C4 8.7 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.8 0 3.4-.5 4.7-1.2M14.2 9.1A3.2 3.2 0 0 1 17 12c0 .3 0 .5-.1.8M12 5.5c5.2 0 8.3 4.3 9.1 5.6-.3.5-1 1.5-2.1 2.7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

function ReceiveIco() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 4v11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7.5 11.5 12 16l4.5-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 20h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function SendIco() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 20V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7.5 12.5 12 8l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 4h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export default function Safe({ onBack, onReceive, onTransfer, onChecks }: Props) {
  const [showBal, setShowBal] = useState(true)
  const [sendOpen, setSendOpen] = useState(false)

  return (
    <div className="safe-wallet">
      <div className="safe-wallet-tex" aria-hidden />

      <header className="safe-wallet-top">
        <button type="button" className="safe-wallet-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="safe-wallet-brand">
          <span className="safe-wallet-mark" aria-hidden>
            <img src="/icon-a.svg" alt="" width={22} height={22} />
            <img src="/icon-a.svg" alt="" width={22} height={22} />
          </span>
          <span className="safe-wallet-ati">ATI</span>
        </div>
        <span className="safe-wallet-back-spacer" aria-hidden />
      </header>

      <main className="safe-wallet-main">
        <div className="safe-wallet-center">
          <button type="button" className="safe-wallet-label" onClick={() => setShowBal(v => !v)}>
            <span>Wallet Balance</span>
            <Eye open={showBal} />
          </button>
          <div className="safe-wallet-amount">{showBal ? '0.00' : '••••'}</div>
          <button type="button" className="safe-wallet-pill">
            <TokenCircle size={18} stroke="var(--gold)" />
            <span>USDT</span>
            <Caret size={12} />
          </button>
          <button type="button" className="safe-wallet-tx">
            <span className="safe-wallet-tx-ico" aria-hidden>⇄</span>
            <span>Transactions</span>
            <span className="safe-wallet-tx-gt" aria-hidden>&gt;</span>
          </button>
        </div>
      </main>

      <div className="safe-wallet-dock">
        <div className="safe-wallet-dock-inner">
          <button type="button" className="safe-wallet-dock-btn" onClick={onReceive}>
            <ReceiveIco />
            <span>Receive</span>
          </button>
          <span className="safe-wallet-dock-rule" aria-hidden />
          <button type="button" className="safe-wallet-dock-btn" onClick={() => setSendOpen(true)}>
            <SendIco />
            <span>Send</span>
          </button>
        </div>
      </div>

      <Sheet open={sendOpen} onClose={() => setSendOpen(false)} label="发送">
        <div className="sheet-title">发送</div>
        <div className="sheet-options">
          <SheetOption icon={<Transfer size={24} stroke="var(--gold)" />} title="普通转账" desc="向链上地址发送资产" onClick={() => { setSendOpen(false); onTransfer() }} />
          <SheetOption icon={<Quantum size={24} stroke="var(--gold)" />} title="量子支票" desc="签发加密支票完成支付" onClick={() => { setSendOpen(false); onChecks() }} />
        </div>
      </Sheet>
    </div>
  )
}
