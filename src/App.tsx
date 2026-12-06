import { useEffect, useRef, useState } from 'react'
import { load } from './lib/store'
import { clearAccount, getAccount, setAccount } from './lib/lock'
import { unlock as unlockVault } from './lib/vault'
import Lock from './pages/Lock'
import Home from './pages/Home'
import Test from './pages/Test'

type Phase = 'setup' | 'lock' | 'home'

const IDLE_MS = 60_000
const GRACE_MS = 500

function App() {
  const [phase, setPhase] = useState<Phase>(() => {
    clearAccount()
    return load('main') ? 'lock' : 'setup'
  })
  const [address, setAddress] = useState('')

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const graceUntilRef = useRef(0)
  const unlockedRef = useRef(false)
  const lockingRef = useRef(false)

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const startIdleTimer = () => {
    clearTimer()
    timerRef.current = setTimeout(() => doLock('idle-60s'), IDLE_MS)
  }

  const doLock = (reason: string) => {
    if (lockingRef.current) {
      console.log('lock skip reentry', reason)
      return
    }
    if (!unlockedRef.current) {
      console.log('lock skip already-locked', reason)
      return
    }
    if (Date.now() < graceUntilRef.current) {
      console.log('lock skip grace', reason)
      return
    }
    lockingRef.current = true
    console.log('lock', reason)
    clearTimer()
    clearAccount()
    unlockedRef.current = false
    setAddress('')
    setPhase(load('main') ? 'lock' : 'setup')
    lockingRef.current = false
  }

  const onUnlocked = (addr: string) => {
    clearTimer()
    graceUntilRef.current = Date.now() + GRACE_MS
    unlockedRef.current = true
    setAddress(addr)
    setPhase('home')
    startIdleTimer()
  }

  useEffect(() => {
    clearAccount()
    clearTimer()
    unlockedRef.current = false
    setAddress('')
    setPhase(load('main') ? 'lock' : 'setup')

    const onVisibility = () => {
      if (document.hidden === true) doLock('visibilitychange:hidden')
    }
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted === true) doLock('pageshow:persisted')
    }
    const onActivity = () => {
      if (!unlockedRef.current) return
      clearTimer()
      startIdleTimer()
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pageshow', onPageShow)
    document.addEventListener('pointerdown', onActivity)
    document.addEventListener('keydown', onActivity)

    return () => {
      clearTimer()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pageshow', onPageShow)
      document.removeEventListener('pointerdown', onActivity)
      document.removeEventListener('keydown', onActivity)
    }
  }, [])

  if (phase === 'home') {
    return <Home address={address || getAccount()?.address || ''} />
  }

  if (phase === 'lock' || load('main')) {
    return (
      <Lock onUnlock={async (pw) => {
        const vault = load('main')
        if (!vault) throw new Error('密码错误')
        const a = await unlockVault(vault, pw)
        setAccount(a)
        onUnlocked(a.address)
      }} />
    )
  }

  return (
    <Test onCreated={() => {
      clearTimer()
      unlockedRef.current = false
      setAddress('')
      setPhase('lock')
    }} />
  )
}

export default App
