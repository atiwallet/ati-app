import { useEffect, useRef, useState } from 'react'
import { load, save } from './lib/store'
import { clearAccount, setAccount } from './lib/lock'
import { clearSafe } from './lib/safe'
import { createVault, readMnemonic, unlock as unlockVault, type Vault } from './lib/vault'
import { a2hsRequired, clearA2hsRequired, isBackupDone, markA2hsRequired, markBackupDone, markNeedsBackup, needsBackup } from './lib/backup'
import { isStandalone } from './lib/pwa'
import Lock from './pages/Lock'
import Home from './pages/Home'
import AddToHome from './components/AddToHome'
import MnemonicBackup from './components/MnemonicBackup'

type Phase = 'locked' | 'a2hs' | 'backup' | 'unlocked'

function App() {
  const [phase, setPhase] = useState<Phase>('locked')
  const [address, setAddress] = useState('')
  const [words, setWords] = useState<string[] | null>(null)
  const unlockedAtRef = useRef(0)
  const pwRef = useRef('')

  const enterHome = () => {
    setWords(null)
    pwRef.current = ''
    unlockedAtRef.current = Date.now()
    setPhase('unlocked')
  }

  const lock = () => {
    if (Date.now() - unlockedAtRef.current < 1000) return
    clearAccount()
    clearSafe()
    setAddress('')
    setWords(null)
    pwRef.current = ''
    setPhase('locked')
  }

  const lockRef = useRef(lock)
  lockRef.current = lock

  useEffect(() => {
    if (phase !== 'unlocked') return
    const onVisibility = () => {
      if (document.hidden === true) lockRef.current()
    }
    const timer = setTimeout(() => {
      lockRef.current()
    }, 300000)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'a2hs') return
    const media = window.matchMedia('(display-mode: standalone)')
    const go = () => {
      if (!isStandalone()) return
      clearA2hsRequired()
      const vault = load('main') as Vault | null
      const password = pwRef.current
      if (!vault || !password) return
      if (!(needsBackup('main') && !isBackupDone('main'))) {
        enterHome()
        return
      }
      void readMnemonic(vault, password).then(phrase => {
        setWords(phrase.trim().split(/\s+/))
        setPhase('backup')
      }).catch(() => {})
    }
    media.addEventListener('change', go)
    return () => media.removeEventListener('change', go)
  }, [phase])

  if (phase === 'unlocked') {
    return <Home address={address} />
  }

  if (phase === 'a2hs') {
    return <AddToHome />
  }

  if (phase === 'backup' && words) {
    return (
      <MnemonicBackup
        words={words}
        title="备份助记词"
        forced
        onDone={() => {
          markBackupDone('main')
          enterHome()
        }}
      />
    )
  }

  return (
    <Lock onUnlock={async (pw) => {
      let vault = load('main') as Vault | null
      if (!vault) {
        const created = await createVault(pw, 0)
        vault = created.vault
        save('main', vault)
        markNeedsBackup('main')
        if (!isStandalone()) markA2hsRequired()
      }
      const account = await unlockVault(vault, pw)
      setAccount(account)
      setAddress(account.address)
      pwRef.current = pw
      if (a2hsRequired() && !isStandalone()) {
        setPhase('a2hs')
        return
      }
      if (isStandalone()) clearA2hsRequired()
      if (needsBackup('main') && !isBackupDone('main')) {
        const phrase = await readMnemonic(vault, pw)
        setWords(phrase.trim().split(/\s+/))
        setPhase('backup')
        return
      }
      enterHome()
    }} />
  )
}

export default App
