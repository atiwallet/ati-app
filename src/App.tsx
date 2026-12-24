import { useCallback, useEffect, useRef, useState } from 'react'
import { load, save } from './lib/store'
import { clearAccount, setAccount } from './lib/lock'
import { clearSafe } from './lib/safe'
import { splitMnemonic } from './lib/mnemonic'
import {
  createVault,
  readMnemonic,
  readPassphrase,
  unlock as unlockVault,
  vaultSecretKind,
  type Vault,
} from './lib/vault'
import { ensureDefaultEvmSlot, readActiveEvmIndex, syncChainAddresses } from './lib/evmAccounts'
import { setMnemonicSession } from './lib/walletSession'
import { canAutoRevealMnemonic, markBackupDone, markMnemonicShownOnce, markNeedsBackup } from './lib/backup'
import { isFourDigitPin, markAuthMode } from './lib/pin'
import { loadDecoy } from './lib/decoy'
import { type ActiveVaultKind } from './lib/session'
import { useI18n } from './components/I18nProvider'
import Lock from './pages/Lock'
import Home from './pages/Home'
import MnemonicBackup from './components/MnemonicBackup'
import Splash from './components/Splash'
import CreateWallet from './pages/CreateWallet'
import DecoyOffer from './pages/DecoyOffer'
import SecurityBanner, { SecurityBannerStack } from './components/SecurityBanner'
import { runStartupEnvCheck } from './lib/envCheck'
import { subscribePinResult } from './lib/nativeNetwork'

type Phase = 'locked' | 'splash' | 'create' | 'restore' | 'backup' | 'decoy' | 'unlocked'

function App() {
  const { t } = useI18n()
  const [phase, setPhase] = useState<Phase>('splash')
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

  const afterSplash = useCallback(() => {
    setPhase(load('main') ? 'locked' : 'create')
  }, [])

  const openVault = async (vault: Vault, pw: string, kind: ActiveVaultKind = 'main') => {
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
        <Home address={address} onEvmAddressChange={next => setAddress(next)} />
      </>
    )
  }

  if (phase === 'splash') {
    return <>{banners}<Splash onDone={afterSplash} /></>
  }

  if (phase === 'create' || phase === 'restore') {
    const restoreOnly = phase === 'restore'
    return (
      <>
        {banners}
        <CreateWallet
          restoreOnly={restoreOnly}
          onCancelRestore={restoreOnly ? () => setPhase('locked') : undefined}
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
        onUnlock={async (pw) => {
          let vault = load('main') as Vault | null
          if (!vault) {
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
          if (vaultSecretKind(vault) !== 'privateKey' && canAutoRevealMnemonic('main')) {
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
