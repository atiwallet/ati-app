import { useState } from 'react'
import { createSafe, hasSafe, unlockSafe } from '../lib/safe'

type Props = {
  onBack: () => void
  onUnlock: () => void
}

export default function SafeGate({ onBack, onUnlock }: Props) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const exists = hasSafe()

  const submit = async () => {
    if (busy || !pw) return
    setBusy(true)
    setErr('')
    try {
      if (exists) await unlockSafe(pw)
      else await createSafe(pw)
      onUnlock()
    } catch {
      setErr('密码错误')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="subpage safe-gate-page">
      <div className="vault-watermark" aria-hidden>
        <img src="/vault_garuda.png" alt="" draggable={false} />
      </div>
      <header className="sub-top">
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">量子隧道</h1>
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
        <button className="lock-btn" type="button" disabled={busy || !pw} onClick={() => void submit()}>
          {exists ? '解锁' : '创建'}
        </button>
      </main>
    </div>
  )
}
