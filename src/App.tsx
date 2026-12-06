import { useEffect, useState } from 'react'
import { load } from './lib/store'
import { armLock, getAccount } from './lib/lock'
import Lock from './pages/Lock'
import Home from './pages/Home'
import Test from './pages/Test'

function App() {
  const [tick, setTick] = useState(0)
  const refresh = () => setTick(t => t + 1)

  useEffect(() => {
    armLock(refresh)
  }, [])

  void tick
  if (getAccount()) return <Home />
  if (load('main')) return <Lock onUnlock={refresh} />
  return <Test onCreated={refresh} />
}

export default App
