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
  const unlockedAtRef = useRef(0)

  const lock = () => {
    if (Date.now() - unlockedAtRef.current < 1000) return
    clearAccount()
    setAddress('')
    setPhase('locked')
  }

  useEffect(() => {
    if (phase !== 'unlocked') return
    const t = setTimeout(lock, 300000)
    const onVisibility = () => {
      if (document.hidden === true) lock()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [phase])

  if (phase === 'unlocked') {
    return <Home address={address} />
  }

  if (!load('main')) {
    return (
      <Test onCreated={() => {
        setPhase('locked')
      }} />
    )
  }

  return (
    <Lock onUnlock={async (pw) => {
      const vault = load('main')
      if (!vault) throw new Error('密码错误')
      const a = await unlockVault(vault, pw)
      setAccount(a)
      setAddress(a.address)
      unlockedAtRef.current = Date.now()
      setPhase('unlocked')
    }} />
  )
}

export default App
