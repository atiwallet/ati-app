import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'

export default function Lock({ onUnlock }: { onUnlock: (pw: string) => Promise<void> }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      await onUnlock(pw)
    } catch {
      setErr('密码错误')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lock">
      <div className="lock-inner">
        <HeaderLogo className="lock-logo" />
        <img className="lock-splash" src="/entry_arms.svg" alt="" />
        <div className="lock-brand">ATI</div>
        <input
          className={`lock-input${err ? ' is-err' : ''}`}
          type="password"
          value={pw}
          onChange={e => { setPw(e.target.value); setErr('') }}
          onKeyDown={e => { if (e.key === 'Enter') void submit() }}
          placeholder="密码"
          autoComplete="current-password"
        />
        {err ? <div className="lock-err">{err}</div> : null}
        <button className="lock-btn" type="button" disabled={busy} onClick={() => void submit()}>
          解锁
        </button>
        <button
          className="lock-reset"
          type="button"
          onClick={() => {
            localStorage.clear()
            location.reload()
          }}
        >
          清空重建
        </button>
      </div>
    </div>
  )
}
