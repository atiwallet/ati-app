import { useCallback, useEffect, useRef, useState } from 'react'
import { load, save } from './lib/store'
import { clearAccount, setAccount } from './lib/lock'
import { clearSafe } from './lib/safe'
import { splitMnemonic } from './lib/mnemonic'
import {
  createVault,
  readMnemonic,
  unlock as unlockVault,
  vaultSecretKind,
  type Vault,
} from './lib/vault'
import { canAutoRevealMnemonic, markBackupDone, markMnemonicShownOnce, markNeedsBackup } from './lib/backup'
import { isFourDigitPin, markAuthMode } from './lib/pin'
import { useI18n } from './components/I18nProvider'
import Lock from './pages/Lock'
import Home from './pages/Home'
import MnemonicBackup from './components/MnemonicBackup'
import Splash from './components/Splash'
import CreateWallet from './pages/CreateWallet'

type Phase = 'locked' | 'splash' | 'create' | 'backup' | 'unlocked'

function App() {
  const { t } = useI18n()
  const [phase, setPhase] = useState<Phase>('splash')
  const [address, setAddress] = useState('')
  const [words, setWords] = useState<string[] | null>(null)
  const backupPinRef = useRef('')
  const unlockedAtRef = useRef(0)

  const enterHome = () => {
    setWords(null)
    backupPinRef.current = ''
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
    backupPinRef.current = ''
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

  if (phase === 'unlocked') {
    return <Home address={address} />
  }

  if (phase === 'splash') {
    return <Splash onDone={afterSplash} />
  }

  if (phase === 'create') {
    return (
      <CreateWallet
        onMnemonicReady={async ({ vault, mnemonic, pin }) => {
          backupPinRef.current = pin
          await openVault(vault, pin)
          setWords(splitMnemonic(mnemonic))
          markMnemonicShownOnce('main')
          setPhase('backup')
        }}
        onIcloudReady={async ({ vault, pin }) => {
          await openVault(vault, pin)
          enterHome()
        }}
        onImportReady={async ({ vault, pin }) => {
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
        title={t('backupMnemonic')}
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
        const mode = isFourDigitPin(pw) ? 'pin4' : 'password'
        const created = await createVault(pw, 0, mode)
        vault = created.vault
        save('main', vault)
        markAuthMode(mode)
        markNeedsBackup('main')
      }
      await openVault(vault, pw)
      if (vaultSecretKind(vault) !== 'privateKey' && canAutoRevealMnemonic('main')) {
        markMnemonicShownOnce('main')
        const phrase = await readMnemonic(vault, pw)
        backupPinRef.current = pw
        setWords(splitMnemonic(phrase))
        setPhase('backup')
        return
      }
      enterHome()
    }} />
  )
}

export default App
