import { useEffect, useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { VaultPage } from '../components/VaultChrome'
import MnemonicBackup from '../components/MnemonicBackup'
import PinPad from '../components/PinPad'
import ShamirPanel from '../components/ShamirPanel'
import ShardPriceCard from '../components/ShardPriceCard'
import { shardFlowUnlocked } from '../lib/ui'
import { useI18n } from '../components/I18nProvider'
import { splitMnemonic } from '../lib/mnemonic'
import { hasSafe, isSafeUnlocked, peekSafeMnemonic, readSafeMnemonic } from '../lib/safe'
import { getActiveVaultKind } from '../lib/session'
import { load } from '../lib/store'
import { readMnemonic, vaultSecretKind, type Vault } from '../lib/vault'
import { markBackupDone, type VaultKind } from '../lib/backup'
import { isPinMode, readAuthMode } from '../lib/pin'
import { appendVaultLog } from '../lib/vaultLog'
import { isSafePin8, SAFE_PIN_LENGTH } from '../lib/safePin'

type Props = {
  kind: VaultKind
  onBack: () => void
}

function spendingKind(kind: VaultKind): 'main' | 'safe' | 'decoy' {
  if (kind === 'safe') return 'safe'
  return getActiveVaultKind() === 'decoy' ? 'decoy' : 'main'
}

function loadSpendingVault(kind: VaultKind): Vault | null {
  const stored = spendingKind(kind)
  if (stored === 'safe') return null
  return load(stored) as Vault | null
}

export default function VaultBackup({ kind, onBack }: Props) {
  const { t } = useI18n()
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [words, setWords] = useState<string[] | null>(null)
  const [shamir, setShamir] = useState(false)
  const [shamirMnemonic, setShamirMnemonic] = useState<string | null>(null)
  const [wantShamir, setWantShamir] = useState(false)
  const [shardOpen, setShardOpen] = useState(() => shardFlowUnlocked())
  const title = kind === 'main' ? t('backupMnemonic') : t('backupSafeMnemonic')
  const vault = kind === 'safe' ? null : loadSpendingVault(kind)
  const privateKeyWallet = kind !== 'safe' && vault != null && vaultSecretKind(vault) === 'privateKey'
  const missing = kind === 'safe' && !hasSafe()
  const pinMode = kind !== 'safe' && (readAuthMode() === 'pin4' || isPinMode())
  const safePin8 = kind === 'safe' && isSafePin8()

  useEffect(() => {
    if (kind !== 'safe' || !isSafeUnlocked()) return
    const phrase = peekSafeMnemonic()
    if (phrase) setWords(splitMnemonic(phrase))
  }, [kind])

  const unlockPhrase = async (value: string) => {
    return kind === 'safe'
      ? await readSafeMnemonic(value)
      : await readMnemonic(loadSpendingVault(kind) as Vault, value)
  }

  const submit = async (value = pw) => {
    if (busy || !value || missing || privateKeyWallet) return
    setBusy(true)
    setErr('')
    try {
      const phrase = await unlockPhrase(value)
      setWords(splitMnemonic(phrase))
      setPw(value)
    } catch {
      setErr(t('wrongPassword'))
      setPw('')
    } finally {
      setBusy(false)
    }
  }

  const openShamir = async (value = pw) => {
    if (busy || missing || privateKeyWallet) return
    if (!value) {
      setShamir(true)
      setShamirMnemonic(null)
      return
    }
    setBusy(true)
    setErr('')
    try {
      const phrase = await unlockPhrase(value)
      setShamirMnemonic(phrase)
      setShamir(true)
      setPw(value)
    } catch {
      setErr(t('wrongPassword'))
      setPw('')
    } finally {
      setBusy(false)
    }
  }

  if (shamir && !shardOpen) {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <button
            type="button"
            className="sub-back"
            onClick={() => {
              setShamir(false)
              setShamirMnemonic(null)
            }}
            aria-label={t('back')}
          >
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className="sub-title">{t('shamirTitle')}</h1>
        </header>
        <main className="sub-body safe-gate">
          <ShardPriceCard
            onUnlocked={() => {
              setShardOpen(true)
              setShamir(false)
              setShamirMnemonic(null)
              if (pinMode || safePin8) {
                setWantShamir(true)
                setPw('')
                return
              }
              void openShamir()
            }}
          />
        </main>
      </div>
    )
  }

  if (shamir) {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <button
            type="button"
            className="sub-back"
            onClick={() => {
              setShamir(false)
              setShamirMnemonic(null)
            }}
            aria-label={t('back')}
          >
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className="sub-title">{t('shamirTitle')}</h1>
        </header>
        <main className="sub-body safe-gate">
          <ShamirPanel mnemonic={shamirMnemonic} />
        </main>
      </div>
    )
  }

  if (words) {
    return (
      <MnemonicBackup
        words={words}
        title={title}
        forced={false}
        onBack={() => {
          setWords(null)
          setPw('')
          onBack()
        }}
        onDone={() => {
          markBackupDone(kind === 'safe' ? 'safe' : spendingKind(kind))
          if (kind === 'safe') appendVaultLog('settings')
          setWords(null)
          setPw('')
          onBack()
        }}
      />
    )
  }

  const body = (
      <main className="sub-body safe-gate">
        {missing ? (
          <p className="safe-sub">{t('safeMnemonicMissing')}</p>
        ) : privateKeyWallet ? (
          <p className="safe-sub">{t('mnemonicUnavailable')}</p>
        ) : (
          <>
            <p className="safe-sub">{kind === 'main' ? t('enterWalletPasswordView') : t('enterVaultPasswordView')}</p>
            {pinMode || safePin8 ? (
              <PinPad
                length={safePin8 ? SAFE_PIN_LENGTH : 4}
                value={pw}
                error={Boolean(err)}
                disabled={busy}
                onChange={value => {
                  setPw(value)
                  setErr('')
                  if (value.length === (safePin8 ? SAFE_PIN_LENGTH : 4)) {
                    if (wantShamir) void openShamir(value)
                    else void submit(value)
                  }
                }}
              />
            ) : (
              <input
                className={`lock-input${err ? ' is-err' : ''}`}
                type="password"
                value={pw}
                onChange={e => { setPw(e.target.value); setErr('') }}
                onKeyDown={e => { if (e.key === 'Enter') void submit() }}
                placeholder={t('password')}
                autoComplete="current-password"
              />
            )}
            {err ? <div className="lock-err">{err}</div> : null}
            {pinMode || safePin8 ? null : (
              <button className="lock-btn" type="button" disabled={busy || !pw} onClick={() => void submit()}>
                {t('view')}
              </button>
            )}
            <button
              className="lock-btn create-secondary"
              type="button"
              disabled={busy}
              onClick={() => {
                if (!shardFlowUnlocked()) {
                  setShamir(true)
                  setShamirMnemonic(null)
                  return
                }
                setShardOpen(true)
                if (pinMode || safePin8) {
                  setWantShamir(true)
                  setPw('')
                  setErr('')
                  return
                }
                void openShamir()
              }}
            >
              {wantShamir ? t('shamirEnterPin') : t('shamirTitle')}
            </button>
          </>
        )}
        {kind !== 'safe' && !privateKeyWallet ? (
          shardOpen ? <ShamirPanel mnemonic={null} /> : <ShardPriceCard onUnlocked={() => setShardOpen(true)} />
        ) : null}
      </main>
  )

  if (kind === 'safe') {
    return (
      <VaultPage title={title} onBack={onBack} backLabel={t('back')}>
        {body}
      </VaultPage>
    )
  }

  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{title}</h1>
      </header>
      {body}
    </div>
  )
}
