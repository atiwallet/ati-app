import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import {
  createSafe,
  hasSafe,
  isSafeUnlocked,
  nextAddress,
  unlockSafe,
} from '../lib/safe'

type Props = {
  onBack: () => void
  onChecks: () => void
}

const ROTATE_S = 180

export default function Safe({ onBack, onChecks }: Props) {
  const [unlocked, setUnlocked] = useState(() => isSafeUnlocked())
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [qr, setQr] = useState<string | null>(null)
  const [left, setLeft] = useState(ROTATE_S)

  useEffect(() => {
    if (!unlocked) return

    let alive = true
    let remaining = ROTATE_S
    let timer: number | undefined

    const paint = async () => {
      try {
        const addr = nextAddress()
        const dataUrl = await QRCode.toDataURL(addr, {
          width: 200,
          margin: 1,
          color: { dark: '#1A1A1A', light: '#EDE9DE' },
        })
        if (!alive) return
        setQr(dataUrl)
        remaining = ROTATE_S
        setLeft(ROTATE_S)
      } catch {
        if (alive) setQr(null)
      }
    }

    void paint()

    timer = window.setInterval(() => {
      remaining -= 1
      if (remaining <= 0) {
        void paint()
        return
      }
      setLeft(remaining)
    }, 1000)

    return () => {
      alive = false
      if (timer != null) window.clearInterval(timer)
      setQr(null)
    }
  }, [unlocked])

  const submit = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      if (hasSafe()) await unlockSafe(pw)
      else await createSafe(pw)
      setUnlocked(true)
      setPw('')
    } catch {
      setErr('密码错误')
    } finally {
      setBusy(false)
    }
  }

  const back = (
    <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )

  if (!unlocked) {
    const exists = hasSafe()
    return (
      <div className="subpage">
        <header className="sub-top">
          {back}
          <h1 className="sub-title">Ati量子安全</h1>
        </header>
        <main className="sub-body safe-gate">
          <p className="safe-sub">独立金库 · 与主库隔离</p>
          <input
            className={`lock-input${err ? ' is-err' : ''}`}
            type="password"
            value={pw}
            onChange={e => { setPw(e.target.value); setErr('') }}
            onKeyDown={e => { if (e.key === 'Enter') void submit() }}
            placeholder={exists ? '输入金库密码' : '设置金库密码'}
            autoComplete="current-password"
          />
          {err ? <div className="lock-err">{err}</div> : null}
          <button className="lock-btn" type="button" disabled={busy} onClick={() => void submit()}>
            {exists ? '解锁' : '创建'}
          </button>
        </main>
      </div>
    )
  }

  return (
    <div className="subpage">
      <header className="sub-top">
        {back}
        <h1 className="sub-title">Ati量子安全</h1>
      </header>
      <main className="sub-body safe-body">
        <p className="safe-sub">独立金库 · 与主库隔离</p>

        <div className="balance-value safe-balance">
          <span className="amount">0.00</span>
          <span className="unit">USDT</span>
        </div>

        <div className="safe-qr-wrap">
          <span className="safe-corner safe-corner-tl" aria-hidden />
          <span className="safe-corner safe-corner-tr" aria-hidden />
          <span className="safe-corner safe-corner-bl" aria-hidden />
          <span className="safe-corner safe-corner-br" aria-hidden />
          {qr ? (
            <img className="safe-qr" src={qr} alt="" width={200} height={200} />
          ) : (
            <div className="safe-qr safe-qr-empty" />
          )}
        </div>
        <p className="safe-scan">扫码收款</p>
        <p className="safe-timer">{left}s</p>

        <div className="safe-actions">
          <button type="button" className="safe-btn" onClick={() => {}}>转入</button>
          <button type="button" className="safe-btn" onClick={() => {}}>转出</button>
        </div>

        <button type="button" className="safe-link" onClick={onChecks}>
          量子支票
        </button>

        <div className="safe-recent">
          <div className="safe-recent-head">最近记录</div>
          <div className="safe-recent-empty">
            <div className="safe-recent-row" />
            <div className="safe-recent-row" />
            <div className="safe-recent-row" />
          </div>
        </div>
      </main>
    </div>
  )
}
