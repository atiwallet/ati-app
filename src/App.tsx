import { useEffect, useRef, useState } from 'react'
import { load } from './lib/store'
import { clearAccount, setAccount } from './lib/lock'
import { unlock as unlockVault } from './lib/vault'
import Lock from './pages/Lock'
import Home from './pages/Home'
import Test from './pages/Test'

function App() {
  const [phase, setPhase] = useState<'locked' | 'unlocked'>('locked')
  const [address, setAddress] = useState('')
  const [lastLockReason, setLastLockReason] = useState('-')
  const [now, setNow] = useState(() => Date.now())
  const unlockedAtRef = useRef(0)

  const lock = (reason: string) => {
    setLastLockReason(reason)
    if (Date.now() - unlockedAtRef.current < 1000) return
    clearAccount()
    setAddress('')
    setPhase(() => 'locked')
  }

  const lockRef = useRef(lock)
  lockRef.current = lock

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (phase !== 'unlocked') return

    const onVisibility = () => {
      if (document.hidden === true) lockRef.current('visibilitychange:hidden')
    }
    const t = setTimeout(() => {
      lockRef.current('idle-300000')
    }, 300000)

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [phase])

  const debug = (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 9999,
      background: 'red',
      color: '#fff',
      fontSize: 12,
      lineHeight: '16px',
      padding: '4px 6px',
      wordBreak: 'break-all',
    }}>
      phase={phase} delta={now - unlockedAtRef.current}ms reason={lastLockReason}
    </div>
  )

  if (phase === 'unlocked') {
    return (
      <>
        {debug}
        <Home address={address} />
      </>
    )
  }

  if (!load('main')) {
    return (
      <>
        {debug}
        <Test onCreated={() => {
          setPhase(() => 'locked')
        }} />
      </>
    )
  }

  return (
    <>
      {debug}
      <Lock onUnlock={async (pw) => {
        const vault = load('main')
        if (!vault) throw new Error('密码错误')
        const a = await unlockVault(vault, pw)
        setAccount(a)
        setAddress(a.address)
        unlockedAtRef.current = Date.now()
        setPhase(() => 'unlocked')
      }} />
    </>
  )
}

export default App
