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

  if (!pinMode) {
    return (
      <div className="lock">
        <div className="lock-watermark" aria-hidden>
          <img src="/entry_arms.svg" alt="" draggable={false} />
        </div>
        <div className="lock-inner">
          <div className="lock-brand">TR</div>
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

  return (
    <div className="pin-screen">
      <header className="pin-top">
        <span className="pin-back is-ghost" aria-hidden />
        <h1>解锁钱包</h1>
      </header>
      <div className="lock-watermark" aria-hidden>
        <img src="/entry_arms.svg" alt="" draggable={false} />
      </div>
      <div className="pin-body">
        <h2 className="pin-heading">输入 4 位密码</h2>
        <p className="pin-lead">为您的钱包验证 4 位安全访问密码</p>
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
        {err ? <div className="lock-err pin-err">{err}</div> : null}
      </div>
      <p className="pin-foot">请妥善保管您的密码，切勿泄露</p>
      <button
        className="lock-reset pin-reset"
        type="button"
        onClick={() => {
          localStorage.clear()
          location.reload()
        }}
      >
        清空重建
      </button>
    </div>
  )
}
