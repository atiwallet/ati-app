import { useEffect, useState } from 'react'
import { load } from './lib/store'
import { armLock, clearAccount } from './lib/lock'
import Lock from './pages/Lock'
import Home from './pages/Home'
import Test from './pages/Test'

function App() {
  const [unlocked, setUnlocked] = useState(false)
  const [hasVault, setHasVault] = useState(() => !!load('main'))

  useEffect(() => {
    clearAccount()
    setUnlocked(false)
    setHasVault(!!load('main'))
    armLock(() => {
      clearAccount()
      setUnlocked(false)
    })
  }, [])

  if (!hasVault) {
    return (
      <Test onCreated={() => {
        setHasVault(true)
        setUnlocked(false)
      }} />
    )
  }

  if (!unlocked) {
    return (
      <Lock onUnlock={() => setUnlocked(true)} />
    )
  }

  return <Home />
}

export default App
