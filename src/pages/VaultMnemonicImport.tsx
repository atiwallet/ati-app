import { useState } from 'react'
import MnemonicBackup from '../components/MnemonicBackup'
import PinPad from '../components/PinPad'
import { VaultPage } from '../components/VaultChrome'
import { useI18n } from '../components/I18nProvider'
import { markBackupDone } from '../lib/backup'
import { isSafePin8, SAFE_PIN_LENGTH } from '../lib/safePin'
import { appendVaultLog } from '../lib/vaultLog'
import {
  importExistingSafeMnemonic,
  validateVaultMnemonicImport,
  vaultImportRequiresBackup,
} from '../lib/vaultMnemonicImport'

type Props = {
  onBack: () => void
}

export default function VaultMnemonicImport({ onBack }: Props) {
  const { t } = useI18n()
  const [draft, setDraft] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingPhrase, setPendingPhrase] = useState<string | null>(null)
  const [words, setWords] = useState<string[] | null>(null)
  const pin8 = isSafePin8()

  const errorText = (code: string, index?: number) => {
    if (code === 'count') return t('invalidMnemonicCount')
    if (code === 'word') return t('invalidMnemonicWord', { n: (index ?? 0) + 1 })
    if (code === 'checksum') return t('invalidMnemonicChecksum')
    if (code === 'duplicate') return t('duplicateMainMnemonic')
    if (code === 'missing') return t('safeMnemonicMissing')
    return t('invalidMnemonic')
  }

  const reviewMnemonic = () => {
    const checked = validateVaultMnemonicImport(draft)
    if (!checked.ok) {
      setErr(errorText(checked.code, checked.index))
      return
    }
    setErr('')
    setPendingPhrase(checked.phrase)
    setPw('')
  }

  const submitPassword = async (value = pw) => {
    if (busy || !pendingPhrase || !value) return
    setBusy(true)
    setErr('')
    try {
      const imported = await importExistingSafeMnemonic(value, pendingPhrase)
      if (!imported.ok) {
        setErr(errorText(imported.code, imported.index))
        setPendingPhrase(null)
        return
      }
      if (!imported.requiresBackup || !vaultImportRequiresBackup()) {
        setErr(t('invalidMnemonic'))
        return
      }
      setWords(imported.words)
      setPw('')
    } catch {
      setErr(t('wrongPassword'))
      setPw('')
    } finally {
      setBusy(false)
    }
  }

  if (words) {
    return (
      <MnemonicBackup
        words={words}
        title={t('useExistingMnemonic')}
        forced={vaultImportRequiresBackup()}
        onDone={() => {
          markBackupDone('safe')
          appendVaultLog('settings')
          setWords(null)
          setPendingPhrase(null)
          setDraft('')
          onBack()
        }}
      />
    )
  }

  return (
    <VaultPage title={t('useExistingMnemonic')} onBack={onBack} backLabel={t('back')}>
      <main className="sub-body safe-gate">
        {pendingPhrase ? (
          <>
            <p className="safe-sub">{t('enterVaultPasswordView')}</p>
            {pin8 ? (
              <PinPad
                length={SAFE_PIN_LENGTH}
                value={pw}
                error={Boolean(err)}
                disabled={busy}
                onChange={value => {
                  setPw(value)
                  setErr('')
                  if (value.length === SAFE_PIN_LENGTH) void submitPassword(value)
                }}
              />
            ) : (
              <input
                className={`lock-input${err ? ' is-err' : ''}`}
                type="password"
                value={pw}
                onChange={e => { setPw(e.target.value); setErr('') }}
                onKeyDown={e => { if (e.key === 'Enter') void submitPassword() }}
                placeholder={t('password')}
                autoComplete="current-password"
              />
            )}
            {err ? <div className="lock-err">{err}</div> : null}
            {pin8 ? null : (
              <button className="lock-btn" type="button" disabled={busy || !pw} onClick={() => void submitPassword()}>
                {t('confirm')}
              </button>
            )}
          </>
        ) : (
          <>
            <p className="safe-sub">{t('useExistingMnemonicLead')}</p>
            <textarea
              className={`lock-input import-secret${err ? ' is-err' : ''}`}
              value={draft}
              onChange={e => { setDraft(e.target.value); setErr('') }}
              placeholder={t('vaultMnemonicPlaceholder')}
              autoComplete="off"
              spellCheck={false}
            />
            {err ? <div className="lock-err">{err}</div> : null}
            <button
              className="lock-btn"
              type="button"
              disabled={!draft.trim()}
              onClick={reviewMnemonic}
            >
              {t('next')}
            </button>
          </>
        )}
      </main>
    </VaultPage>
  )
}
