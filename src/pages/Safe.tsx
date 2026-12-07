import { useState } from 'react'
import { Sheet, SheetOption } from '../components/Sheet'
import { Quantum, Transfer } from '../components/Icons'

type Props = {
  onBack: () => void
  onReceive: () => void
  onTransfer: () => void
  onChecks: () => void
}

function Eye({ open }: { open: boolean }) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      {open ? (
        <>
          <path
            d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <path d="M3 4.5l17 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M9.2 9.4A3.2 3.2 0 0 0 12 15.2c.7 0 1.3-.2 1.9-.6M6.2 7.1C4 8.7 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.8 0 3.4-.5 4.7-1.2M14.2 9.1A3.2 3.2 0 0 1 17 12c0 .3 0 .5-.1.8M12 5.5c5.2 0 8.3 4.3 9.1 5.6-.3.5-1 1.5-2.1 2.7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  )
}

function TokenT() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 9.25h8M12 9.25v6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function CaretDown() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M8 10l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SwapArrows() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 7h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M15 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 17H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 14l-3 3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ReceiveArrow() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 7l10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 17h8v-8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SendArrow() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 17L17 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 7h8v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CloseX() {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" stroke="#000" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

function MenuBars() {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export default function Safe({ onBack, onReceive, onTransfer, onChecks }: Props) {
  const [showBal, setShowBal] = useState(true)
  const [sendOpen, setSendOpen] = useState(false)

  return (
    <div className="qw">
      <div className="qw-beam" aria-hidden />
      <header className="qw-top">
        <button type="button" className="qw-close" onClick={onBack} aria-label="关闭">
          <CloseX />
        </button>
        <div className="qw-brand">ATI</div>
        <button type="button" className="qw-menu" aria-label="菜单">
          <MenuBars />
        </button>
      </header>

      <main className="qw-main">
        <div className="qw-center">
          <button type="button" className="qw-label" onClick={() => setShowBal(v => !v)}>
            <span>Quantum Wallet</span>
            <Eye open={showBal} />
          </button>
          <div className="qw-amount">{showBal ? '0.00' : '••••'}</div>
          <button type="button" className="qw-pill">
            <TokenT />
            <span>USDT</span>
            <CaretDown />
          </button>
          <button type="button" className="qw-tx">
            <SwapArrows />
            <span>Transactions</span>
            <span className="qw-tx-caret" aria-hidden>›</span>
          </button>
        </div>
      </main>

      <div className="qw-dock">
        <button type="button" className="qw-dock-btn" onClick={onReceive}>
          <span>Receive</span>
          <ReceiveArrow />
        </button>
        <span className="qw-dock-split" aria-hidden />
        <button type="button" className="qw-dock-btn qw-dock-send" onClick={() => setSendOpen(true)}>
          <span>Send</span>
          <SendArrow />
        </button>
      </div>

      <Sheet open={sendOpen} onClose={() => setSendOpen(false)} label="发送">
        <div className="sheet-title">发送</div>
        <div className="sheet-options">
          <SheetOption
            icon={<Transfer size={24} stroke="var(--gold)" />}
            title="普通转账"
            desc="向链上地址发送资产"
            onClick={() => {
              setSendOpen(false)
              onTransfer()
            }}
          />
          <SheetOption
            icon={<Quantum size={24} stroke="var(--gold)" />}
            title="量子支票"
            desc="签发加密支票完成支付"
            onClick={() => {
              setSendOpen(false)
              onChecks()
            }}
          />
        </div>
      </Sheet>
    </div>
  )
}
