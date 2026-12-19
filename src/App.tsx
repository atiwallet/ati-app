import { useCallback, useEffect, useRef, useState } from 'react'
import { load, save } from './lib/store'
import { clearAccount, setAccount } from './lib/lock'
import { clearSafe } from './lib/safe'
import { createVault, readMnemonic, unlock as unlockVault, type Vault } from './lib/vault'
import { isBackupDone, markBackupDone, markNeedsBackup, needsBackup } from './lib/backup'
import { isStandalone } from './lib/pwa'
import Lock from './pages/Lock'
import Home from './pages/Home'
import AddToHome from './components/AddToHome'
import MnemonicBackup from './components/MnemonicBackup'
import Splash from './components/Splash'
import CreateWallet from './pages/CreateWallet'

type Phase = 'locked' | 'a2hs' | 'splash' | 'create' | 'backup' | 'unlocked'

function App() {
  const [phase, setPhase] = useState<Phase>(() => (isStandalone() ? 'splash' : 'a2hs'))
  const [address, setAddress] = useState('')
  const [words, setWords] = useState<string[] | null>(null)
  const unlockedAtRef = useRef(0)

  const enterHome = () => {
    setWords(null)
    unlockedAtRef.current = Date.now()
    setPhase('unlocked')
  }

  const afterSplash = useCallback(() => {
    setPhase(load('main') ? 'locked' : 'create')
  }, [])

  const openVault = async (vault: Vault, pw: string) => {
    const account = await unlockVault(vault, pw)
    setAccount(account)
    setAddress(account.address)
    return account
  }

  const lock = () => {
    if (Date.now() - unlockedAtRef.current < 1000) return
    clearAccount()
    clearSafe()
    setAddress('')
    setWords(null)
    setPhase(isStandalone() ? 'locked' : 'a2hs')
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
      if (isStandalone()) setPhase('splash')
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

  if (phase === 'splash') {
    return <Splash onDone={afterSplash} />
  }

  if (phase === 'create') {
    return (
      <CreateWallet
        onMnemonicReady={async ({ vault, mnemonic, pin }) => {
          await openVault(vault, pin)
          setWords(mnemonic.trim().split(/\s+/))
          setPhase('backup')
        }}
        onIcloudReady={async ({ vault, pin }) => {
          await openVault(vault, pin)
          enterHome()
        }}
      />
    )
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
      }
      await openVault(vault, pw)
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
