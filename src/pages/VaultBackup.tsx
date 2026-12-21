import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { VaultPage } from '../components/VaultChrome'
import MnemonicBackup from '../components/MnemonicBackup'
import PinPad from '../components/PinPad'
import { useI18n } from '../components/I18nProvider'
import { convertMnemonic, detectMnemonicLang, splitMnemonic, type MnemonicLang } from '../lib/mnemonic'
import { hasSafe, readSafeMnemonic, readSafeMnemonicLang, rewriteSafeMnemonic } from '../lib/safe'
import { load, save } from '../lib/store'
import { createVaultFromMnemonic, readMnemonic, vaultSecretKind, type Vault } from '../lib/vault'
import { markBackupDone, type VaultKind } from '../lib/backup'
import { isPinMode, readAuthMode } from '../lib/pin'
import { appendVaultLog } from '../lib/vaultLog'
import { isSafePin8 } from '../lib/safePin'

type Props = {
  kind: VaultKind
  onBack: () => void
}

export default function VaultBackup({ kind, onBack }: Props) {
  const { t } = useI18n()
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [words, setWords] = useState<string[] | null>(null)
  const [mnemonicLang, setMnemonicLang] = useState<MnemonicLang>('en')
  const title = kind === 'main' ? t('backupMnemonic') : t('backupSafeMnemonic')
  const vault = kind === 'main' ? load('main') as Vault | null : null
  const privateKeyWallet = kind === 'main' && vault != null && vaultSecretKind(vault) === 'privateKey'
  const missing = kind === 'safe' && !hasSafe()
  const pinMode = kind === 'main' && (readAuthMode() === 'pin4' || isPinMode())
  const safePin8 = kind === 'safe' && isSafePin8()

  const submit = async (value = pw) => {
    if (busy || !value || missing || privateKeyWallet) return
    setBusy(true)
    setErr('')
    try {
      const phrase = kind === 'main'
        ? await readMnemonic(load('main') as Vault, value)
        : await readSafeMnemonic(value)
      const lang = kind === 'main'
        ? ((load('main') as Vault).mnemonicLang ?? detectMnemonicLang(phrase) ?? 'en')
        : (readSafeMnemonicLang() !== 'en' ? readSafeMnemonicLang() : (detectMnemonicLang(phrase) ?? 'en'))
      setMnemonicLang(lang)
      setWords(splitMnemonic(phrase))
      setPw(value)
    } catch {
      setErr(t('wrongPassword'))
      setPw('')
    } finally {
      setBusy(false)
    }
  }

  const switchLang = async (next: MnemonicLang) => {
    if (!words || next === mnemonicLang) return
    const phrase = words.join(' ')
    const converted = convertMnemonic(phrase, mnemonicLang, next)
    if (kind === 'main') {
      const current = load('main') as Vault
      const created = await createVaultFromMnemonic(converted, pw, 0, current.authMode ?? 'pin4', next)
      save('main', created.vault)
    } else {
      await rewriteSafeMnemonic(pw, converted, next)
    }
    setMnemonicLang(next)
    setWords(splitMnemonic(converted))
  }

  if (words) {
    return (
      <MnemonicBackup
        words={words}
        title={title}
        forced={false}
        mnemonicLang={mnemonicLang}
        onMnemonicLang={switchLang}
        onBack={() => {
          setWords(null)
          setPw('')
          onBack()
        }}
        onDone={() => {
          markBackupDone(kind)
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
                length={safePin8 ? 8 : 4}
                value={pw}
                error={Boolean(err)}
                disabled={busy}
                onChange={value => {
                  setPw(value)
                  setErr('')
                  if (value.length === (safePin8 ? 8 : 4)) void submit(value)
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
          </>
        )}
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
