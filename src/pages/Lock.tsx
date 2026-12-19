import { useState } from 'react'
import PinPad from '../components/PinPad'
import { isPinMode } from '../lib/pin'

export default function Lock({ onUnlock }: { onUnlock: (pw: string) => Promise<void> }) {
  const pinMode = isPinMode()
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (value = pw) => {
    if (busy || !value) return
    setBusy(true)
    setErr('')
    try {
      await onUnlock(value)
    } catch {
      setErr('密码错误')
      setPw('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lock">
      <div className="lock-watermark" aria-hidden>
        <img src="/entry_arms.svg" alt="" draggable={false} />
      </div>
      <div className="lock-inner">
        <div className="lock-brand">TR</div>
        {pinMode ? (
          <>
            <p className="create-sub">输入 4 位密码</p>
            <PinPad
              value={pw}
              error={Boolean(err)}
              disabled={busy}
              onChange={value => {
                setPw(value)
                setErr('')
                if (value.length === 4) void submit(value)
              }}
            />
          </>
        ) : (
          <input
            className={`lock-input${err ? ' is-err' : ''}`}
            type="password"
            value={pw}
            onChange={e => { setPw(e.target.value); setErr('') }}
            onKeyDown={e => { if (e.key === 'Enter') void submit() }}
            placeholder="密码"
            autoComplete="current-password"
          />
        )}
        {err ? <div className="lock-err">{err}</div> : null}
        {pinMode ? null : (
          <button className="lock-btn" type="button" disabled={busy} onClick={() => void submit()}>
            解锁
          </button>
        )}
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
