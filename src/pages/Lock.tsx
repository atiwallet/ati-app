import { useState } from 'react'
import PinPad from '../components/PinPad'
import { useLockout } from '../components/useLockout'
import { lockoutMessage, recordUnlockFailure, recordUnlockSuccess } from '../lib/lockout'
import { isPinMode } from '../lib/pin'

export default function Lock({ onUnlock }: { onUnlock: (pw: string) => Promise<void> }) {
  const pinMode = isPinMode()
  const lockout = useLockout('main')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const status = lockout.message

  const submit = async (value = pw) => {
    if (busy || !value || lockout.locked) return
    setBusy(true)
    try {
      await onUnlock(value)
      recordUnlockSuccess('main')
      lockout.refresh()
    } catch {
      recordUnlockFailure('main')
      lockout.refresh()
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
            className={`lock-input${status ? ' is-err' : ''}`}
            type="password"
            value={pw}
            disabled={busy || lockout.locked}
            onChange={e => setPw(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') void submit() }}
            placeholder="密码"
            autoComplete="current-password"
          />
          {status ? <div className="lock-err">{status}</div> : null}
          <button className="lock-btn" type="button" disabled={busy || lockout.locked || !pw} onClick={() => void submit()}>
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
        <p className="pin-lead">{lockout.locked ? lockoutMessage('main') : '为您的钱包验证 4 位安全访问密码'}</p>
        <PinPad
          value={pw}
          error={Boolean(status)}
          disabled={busy || lockout.locked}
          onChange={value => {
            if (lockout.locked) return
            setPw(value)
            if (value.length === 4) void submit(value)
          }}
        />
        {status && !lockout.locked ? <div className="lock-err pin-err">{status}</div> : null}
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
