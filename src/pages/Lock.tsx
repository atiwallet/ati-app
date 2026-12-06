import { useState } from 'react'
import { unlock } from '../lib/vault'
import { load } from '../lib/store'
import { setAccount } from '../lib/lock'

export default function Lock({ onUnlock }: { onUnlock: (address: string) => void }) {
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
        const vault = load('main')
        if (!vault) { setErr('密码错误'); return }
        try {
          const a = await unlock(vault, pw)
          setAccount(a)
          onUnlock(a.address)
        } catch {
          setErr('密码错误')
        }
      }}>解锁</button>
      {err && <div>{err}</div>}
    </div>
  )
}
