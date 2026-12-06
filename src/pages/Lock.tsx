import { useState } from 'react'

export default function Lock({ onUnlock }: { onUnlock: (pw: string) => Promise<void> }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  return (
    <div style={{ padding: 24 }}>
      <div>锁定</div>
      <input
        type="password"
        value={pw}
        onChange={e => { setPw(e.target.value); setErr('') }}
        placeholder="密码"
        autoComplete="current-password"
      />
      <button onClick={async () => {
        try {
          await onUnlock(pw)
        } catch {
          setErr('密码错误')
        }
      }}>解锁</button>
      {err && <div>{err}</div>}
    </div>
  )
}
