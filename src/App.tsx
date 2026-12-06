import { useEffect, useState } from 'react'
import { load } from './lib/store'
import { armLock, clearAccount, getAccount } from './lib/lock'
import Lock from './pages/Lock'
import Home from './pages/Home'
import Test from './pages/Test'

type Phase = 'setup' | 'lock' | 'home'

function App() {
  const [phase, setPhase] = useState<Phase>(() => {
    clearAccount()
    return load('main') ? 'lock' : 'setup'
  })
  const [address, setAddress] = useState('')

  useEffect(() => {
    clearAccount()
    setAddress('')
    setPhase(load('main') ? 'lock' : 'setup')
    armLock(() => {
      clearAccount()
      setAddress('')
      setPhase(load('main') ? 'lock' : 'setup')
    })
  }, [])

  if (phase === 'home' && address && getAccount()) {
    return <Home address={address} />
  }

  if (phase === 'lock' || load('main')) {
    return (
      <Lock onUnlock={(addr) => {
        setAddress(addr)
        setPhase('home')
      }} />
    )
  }

  return (
    <Test onCreated={() => {
      setAddress('')
      setPhase('lock')
    }} />
  )
}

export default App
