import { useState } from 'react'
import LanguagePicker from '../components/LanguagePicker'
import { useI18n } from '../components/I18nProvider'
import { createDecoyVault, loadMainVault } from '../lib/decoy'
import { hasSafe, readStoredSafeAddress } from '../lib/safe'
import { isCustomPassword, isFourDigitPin, readAuthMode } from '../lib/pin'

type Props = {
  onSkip: () => void
  onCreated: () => void
}

export default function DecoyOffer({ onSkip, onCreated }: Props) {
  const { t } = useI18n()
  const pinMode = readAuthMode() === 'pin4'
  const [creating, setCreating] = useState(false)
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [decoyAddr, setDecoyAddr] = useState('')
  const mainAddr = loadMainVault()?.addr ?? ''
  const safeAddr = hasSafe() ? (readStoredSafeAddress() ?? '') : ''

  const submit = async () => {
    if (busy) return
    if (pinMode ? !isFourDigitPin(pw) : !isCustomPassword(pw)) {
      setErr(pinMode ? t('setPin') : t('customPasswordMin'))
      return
    }
    if (pw !== confirm) {
      setErr(t('passwordsMismatch'))
      setConfirm('')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const created = await createDecoyVault(pw, pinMode ? 'pin4' : 'password')
      setDecoyAddr(created.vault.addr)
      onCreated()
    } catch {
      setErr(t('createFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="create-flow">
      <header className="pin-top">
        <span className="pin-back is-ghost" aria-hidden />
        <h1>{t('createWallet')}</h1>
        <LanguagePicker compact />
      </header>
      <div className="gate-card create-follow vault-list">
        <h2 className="create-heading">{t('decoyWallet')}</h2>
        <p className="create-lead">{t('decoyLead')}</p>
        <article className="vault-card">
          <div className="vault-card-top">
            <span className="vault-card-title">{t('mainVault')}</span>
          </div>
          <code className="vault-card-addr">{mainAddr || '—'}</code>
        </article>
        <article className="vault-card">
          <div className="vault-card-top">
            <span className="vault-card-title">{t('safeVault')}</span>
          </div>
          <code className="vault-card-addr">{safeAddr || t('safeMnemonicMissing')}</code>
        </article>
        {decoyAddr ? (
          <article className="vault-card is-decoy">
            <div className="vault-card-top">
              <span className="vault-card-title">{t('decoyWallet')}</span>
              <span className="decoy-badge">{t('decoyBadge')}</span>
            </div>
            <p className="vault-card-copy">{t('decoyIndependent')}</p>
            <code className="vault-card-addr">{decoyAddr}</code>
            <button className="lock-btn" type="button" onClick={onSkip}>
              {t('savedEnterWallet')}
            </button>
          </article>
        ) : creating ? (
          <>
            <input
              className={`lock-input${err ? ' is-err' : ''}`}
              type="password"
              value={pw}
              onChange={e => { setPw(e.target.value); setErr('') }}
              placeholder={pinMode ? t('setPin') : t('customPasswordPlaceholder')}
              autoComplete="new-password"
            />
            <input
              className={`lock-input${err ? ' is-err' : ''}`}
              style={{ marginTop: 12 }}
              type="password"
              value={confirm}
              onChange={e => { setConfirm(e.target.value); setErr('') }}
              placeholder={pinMode ? t('confirmPin') : t('customPasswordAgain')}
              autoComplete="new-password"
            />
            {err ? <div className="lock-err">{err}</div> : null}
            <button className="lock-btn" type="button" disabled={busy || !pw || !confirm} onClick={() => void submit()}>
              {t('decoyCreate')}
            </button>
            <button className="lock-btn create-secondary" type="button" onClick={onSkip}>
              {t('decoySkip')}
            </button>
          </>
        ) : (
          <>
            <button className="lock-btn" type="button" onClick={() => setCreating(true)}>
              {t('decoyCreate')}
            </button>
            <button className="lock-btn create-secondary" type="button" onClick={onSkip}>
              {t('decoySkip')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
