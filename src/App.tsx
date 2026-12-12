import { useEffect, useRef, useState } from 'react'
import { load, save } from './lib/store'
import { clearAccount, setAccount } from './lib/lock'
import { clearSafe } from './lib/safe'
import { createVault, unlock as unlockVault, type Vault } from './lib/vault'
import Lock from './pages/Lock'
import Home from './pages/Home'

function App() {
  const [phase, setPhase] = useState<'locked' | 'unlocked'>('locked')
  const [address, setAddress] = useState('')
  const unlockedAtRef = useRef(0)

  const lock = () => {
    if (Date.now() - unlockedAtRef.current < 1000) return
    clearAccount()
    clearSafe()
    setAddress('')
    setPhase(() => 'locked')
  }

  const lockRef = useRef(lock)
  lockRef.current = lock

  useEffect(() => {
    if (phase !== 'unlocked') return

    const onVisibility = () => {
      if (document.hidden === true) lockRef.current()
    }
    const t = setTimeout(() => {
      lockRef.current()
    }, 300000)

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [phase])

  if (phase === 'unlocked') {
    return (
      <>
        <img className="app-logo" src="/logo_arms.png" alt="" />
        <Home address={address} />
      </>
    )
  }

  return (
    <>
      <img className="app-logo" src="/logo_arms.png" alt="" />
    <Lock onUnlock={async (pw) => {
      let vault = load('main') as Vault | null
      if (!vault) {
        vault = await createVault(pw, 0)
        save('main', vault)
      }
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
