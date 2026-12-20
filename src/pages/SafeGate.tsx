import { useState } from 'react'
import { createSafe, hasSafe, unlockSafe } from '../lib/safe'
import { recordUnlockFailure, recordUnlockSuccess } from '../lib/lockout'
import { useLockout } from '../components/useLockout'

type Props = {
  onBack: () => void
  onUnlock: () => void
}

export default function SafeGate({ onBack, onUnlock }: Props) {
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const exists = hasSafe()
  const lockout = useLockout('safe')
  const status = exists ? lockout.message : err

  const submit = async () => {
    if (busy || !pw || (exists && lockout.locked)) return
    if (!exists && pw !== confirm) {
      setErr('两次密码不一致')
      setConfirm('')
      return
    }
    setBusy(true)
    setErr('')
    try {
      if (exists) {
        await unlockSafe(pw)
        recordUnlockSuccess('safe')
        lockout.refresh()
        onUnlock()
      } else {
        await createSafe(pw)
        onUnlock()
      }
    } catch {
      if (exists) {
        recordUnlockFailure('safe')
        lockout.refresh()
      }
      setPw('')
      setConfirm('')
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
          className={`lock-input${status ? ' is-err' : ''}`}
          type="password"
          value={pw}
          disabled={busy || (exists && lockout.locked)}
          onChange={e => {
            setErr('')
            setPw(e.target.value)
          }}
          onKeyDown={e => { if (e.key === 'Enter') void submit() }}
          placeholder={exists ? '输入金库密码' : '设置金库密码'}
          autoComplete={exists ? 'current-password' : 'new-password'}
        />
        {exists ? null : (
          <input
            className={`lock-input${status ? ' is-err' : ''}`}
            style={{ marginTop: 12 }}
            type="password"
            value={confirm}
            disabled={busy}
            onChange={e => {
              setErr('')
              setConfirm(e.target.value)
            }}
            onKeyDown={e => { if (e.key === 'Enter') void submit() }}
            placeholder="确认金库密码"
            autoComplete="new-password"
          />
        )}
        {status ? <div className="lock-err">{status}</div> : null}
        <button
          className="lock-btn"
          type="button"
          disabled={busy || !pw || (!exists && !confirm) || (exists && lockout.locked)}
          onClick={() => void submit()}
        >
          {exists ? '解锁' : '创建'}
        </button>
      </main>
    </div>
  )
}
