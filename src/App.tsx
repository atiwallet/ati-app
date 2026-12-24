import { useEffect, useRef, useState } from 'react'
import { load, save } from './lib/store'
import { clearAccount, setAccount } from './lib/lock'
import { clearSafe } from './lib/safe'
import { splitMnemonic } from './lib/mnemonic'
import {
  createVault,
  readMnemonic,
  readPassphrase,
  unlock as unlockVault,
  unlockWatch,
  vaultIsWatch,
  vaultSecretKind,
  type Vault,
} from './lib/vault'
import { ensureDefaultEvmSlot, readActiveEvmIndex, resetEvmWalletState, syncChainAddresses } from './lib/evmAccounts'
import { setMnemonicSession } from './lib/walletSession'
import { canAutoRevealMnemonic, markBackupDone, markMnemonicShownOnce, markNeedsBackup } from './lib/backup'
import { isFourDigitPin, markAuthMode } from './lib/pin'
import { loadDecoy } from './lib/decoy'
import { type ActiveVaultKind } from './lib/session'
import { useI18n } from './components/I18nProvider'
import Lock from './pages/Lock'
import Home from './pages/Home'
import MnemonicBackup from './components/MnemonicBackup'
import CreateWallet from './pages/CreateWallet'
import DecoyOffer from './pages/DecoyOffer'
import SecurityBanner, { SecurityBannerStack } from './components/SecurityBanner'
import { runStartupEnvCheck } from './lib/envCheck'
import { subscribePinResult } from './lib/nativeNetwork'

type Phase = 'locked' | 'create' | 'restore' | 'watch' | 'backup' | 'decoy' | 'unlocked'

function App() {
  const { t } = useI18n()
  const [phase, setPhase] = useState<Phase>(() => (load('main') ? 'locked' : 'create'))
  const [address, setAddress] = useState('')
  const [words, setWords] = useState<string[] | null>(null)
  const backupPinRef = useRef('')
  const unlockedAtRef = useRef(0)
  const [envWarning, setEnvWarning] = useState<string | null>(null)
  const [pinWarning, setPinWarning] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void runStartupEnvCheck().then(result => {
      if (!cancelled) setEnvWarning(result.warning)
    })
    const unsubscribe = subscribePinResult(result => {
      if (result.warning) setPinWarning(result.warning)
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  const enterHome = () => {
    setWords(null)
    backupPinRef.current = ''
    unlockedAtRef.current = Date.now()
    setPhase('unlocked')
  }

  const offerDecoyOrHome = () => {
    setWords(null)
    backupPinRef.current = ''
    setPhase('decoy')
  }

  const openVault = async (vault: Vault, pw: string, kind: ActiveVaultKind = 'main') => {
    if (vaultIsWatch(vault)) {
      const watched = await unlockWatch(vault, pw)
      clearAccount()
      setMnemonicSession(null)
      setAddress(watched)
      return null
    }
    ensureDefaultEvmSlot()
    const addressIndex = readActiveEvmIndex()
    const account = await unlockVault(vault, pw, addressIndex)
    setAccount(account, kind)
    setAddress(account.address)
    if (vaultSecretKind(vault) === 'mnemonic') {
      const mnemonic = await readMnemonic(vault, pw)
      const passphrase = await readPassphrase(vault, pw)
      setMnemonicSession({ mnemonic, passphrase, accountIndex: addressIndex })
      syncChainAddresses(account.address)
    } else {
      setMnemonicSession(null)
    }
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

  const banners = (
    <SecurityBannerStack>
      {envWarning ? (
        <SecurityBanner
          tone="yellow"
          text={envWarning}
          testId="env-warning-banner"
          onDismiss={() => setEnvWarning(null)}
        />
      ) : null}
      {pinWarning ? (
        <SecurityBanner
          tone="yellow"
          text={pinWarning}
          testId="pin-warning-banner"
          onDismiss={() => setPinWarning(null)}
        />
      ) : null}
    </SecurityBannerStack>
  )

  if (phase === 'unlocked') {
    return (
      <>
        {banners}
        <Home address={address} onEvmAddressChange={next => setAddress(next)} onLock={lock} />
      </>
    )
  }

  if (phase === 'create' || phase === 'restore' || phase === 'watch') {
    const restoreOnly = phase === 'restore'
    const watchOnly = phase === 'watch'
    return (
      <>
        {banners}
        <CreateWallet
          restoreOnly={restoreOnly}
          watchOnly={watchOnly}
          onCancelRestore={restoreOnly || watchOnly ? () => setPhase(load('main') ? 'locked' : 'create') : undefined}
          onWatchReady={async ({ vault, pin }) => {
            await openVault(vault, pin)
            enterHome()
          }}
          onMnemonicReady={async ({ vault, mnemonic, pin }) => {
            backupPinRef.current = pin
            await openVault(vault, pin)
            setWords(splitMnemonic(mnemonic))
            markMnemonicShownOnce('main')
            setPhase('backup')
          }}
          onIcloudReady={async ({ vault, pin }) => {
            await openVault(vault, pin)
            offerDecoyOrHome()
          }}
          onImportReady={async ({ vault, pin }) => {
            await openVault(vault, pin)
            offerDecoyOrHome()
          }}
        />
      </>
    )
  }

  if (phase === 'backup' && words) {
    return (
      <>
        {banners}
        <MnemonicBackup
          words={words}
          title={t('backupMnemonic')}
          forced
          onDone={() => {
            markBackupDone('main')
            offerDecoyOrHome()
          }}
        />
      </>
    )
  }

  if (phase === 'decoy') {
    return <>{banners}<DecoyOffer onSkip={enterHome} onCreated={() => {}} /></>
  }

  return (
    <>
      {banners}
      <Lock
        onRestoreMnemonic={() => setPhase('restore')}
        onWatchLogin={() => setPhase('watch')}
        onUnlock={async (pw) => {
          let vault = load('main') as Vault | null
          if (!vault) {
            resetEvmWalletState()
            const mode = isFourDigitPin(pw) ? 'pin4' : 'password'
            const created = await createVault(pw, 0, mode)
            vault = created.vault
            save('main', vault)
            markAuthMode(mode)
            markNeedsBackup('main')
          }
          try {
            await openVault(vault, pw, 'main')
          } catch (error) {
            const decoy = loadDecoy()
            if (!decoy) throw error
            await openVault(decoy, pw, 'decoy')
            enterHome()
            return
          }
          if (!vaultIsWatch(vault) && vaultSecretKind(vault) !== 'privateKey' && canAutoRevealMnemonic('main')) {
            markMnemonicShownOnce('main')
            const phrase = await readMnemonic(vault, pw)
            backupPinRef.current = pw
            setWords(splitMnemonic(phrase))
            setPhase('backup')
            return
          }
          enterHome()
        }}
      />
    </>
  )
}

export default App
