import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { createDecoyVault, hasDecoy, loadDecoy, loadMainVault } from '../lib/decoy'
import { hasSafe, readStoredSafeAddress } from '../lib/safe'
import { isCustomPassword, isFourDigitPin, readAuthMode } from '../lib/pin'

type Props = {
  onBack: () => void
}

export default function VaultList({ onBack }: Props) {
  const { t } = useI18n()
  const main = loadMainVault()
  const decoy = loadDecoy()
  const safeAddr = readStoredSafeAddress()
  const [creating, setCreating] = useState(false)
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [createdAddr, setCreatedAddr] = useState(decoy?.addr ?? '')
  const pinMode = readAuthMode() === 'pin4'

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
      setCreatedAddr(created.vault.addr)
      setCreating(false)
      setPw('')
      setConfirm('')
    } catch {
      setErr(t('createFailed'))
    } finally {
      setBusy(false)
    }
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
        <h1 className="sub-title">{t('vaultList')}</h1>
      </header>
      <main className="sub-body settings-body vault-list">
        <article className="vault-card">
          <div className="vault-card-top">
            <span className="vault-card-title">{t('mainVault')}</span>
          </div>
          <code className="vault-card-addr">{main?.addr ?? '—'}</code>
        </article>
        <article className="vault-card">
          <div className="vault-card-top">
            <span className="vault-card-title">{t('safeVault')}</span>
          </div>
          <code className="vault-card-addr">{hasSafe() ? (safeAddr ?? t('safeVaultLocked')) : t('safeMnemonicMissing')}</code>
        </article>
        <article className="vault-card is-decoy">
          <div className="vault-card-top">
            <span className="vault-card-title">{t('decoyWallet')}</span>
            <span className="decoy-badge">{t('decoyBadge')}</span>
          </div>
          <p className="vault-card-copy">{t('decoyIndependent')}</p>
          <code className="vault-card-addr">{createdAddr || decoy?.addr || t('decoyMissing')}</code>
        </article>
        {hasDecoy() || createdAddr ? null : creating ? (
          <div className="gate-card create-follow">
            <p className="create-lead">{t('decoyLead')}</p>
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
          </div>
        ) : (
          <button className="lock-btn" type="button" onClick={() => setCreating(true)}>
            {t('decoyCreate')}
          </button>
        )}
      </main>
    </div>
  )
}
