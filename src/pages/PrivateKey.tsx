import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import PinPad from '../components/PinPad'
import { useI18n } from '../components/I18nProvider'
import { getActiveVaultKind } from '../lib/session'
import { load } from '../lib/store'
import { readPrivateKey, type Vault } from '../lib/vault'
import { isPinMode, readAuthMode } from '../lib/pin'

type Props = {
  onBack: () => void
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      /* fallback below */
    }
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  area.remove()
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      {open ? (
        <>
          <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <path d="M3 4.5l17 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M9.2 9.4A3.2 3.2 0 0 0 12 15.2c.7 0 1.3-.2 1.9-.6M6.2 7.1C4 8.7 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.8 0 3.4-.5 4.7-1.2M14.2 9.1A3.2 3.2 0 0 1 17 12c0 .3 0 .5-.1.8M12 5.5c5.2 0 8.3 4.3 9.1 5.6-.3.5-1 1.5-2.1 2.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}

export default function PrivateKey({ onBack }: Props) {
  const { t } = useI18n()
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [secret, setSecret] = useState('')
  const [visible, setVisible] = useState(false)
  const [copied, setCopied] = useState(false)
  const pinMode = readAuthMode() === 'pin4' || isPinMode()

  const submit = async (value = pw) => {
    if (busy || !value) return
    setBusy(true)
    setErr('')
    try {
      const kind = getActiveVaultKind() === 'decoy' ? 'decoy' : 'main'
      const key = await readPrivateKey(load(kind) as Vault, value)
      setSecret(key)
      setPw('')
      setVisible(false)
    } catch {
      setErr(t('wrongPassword'))
      setPw('')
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
        <h1 className="sub-title">{t('exportPrivateKey')}</h1>
      </header>
      <main className="sub-body safe-gate">
        {secret ? (
          <>
            <p className="safe-sub">{t('privateKeyLead')}</p>
            <div className={`private-key-box${visible ? '' : ' is-masked'}`}>
              {visible ? secret : '••••••••••••••••••••••••••••••••'}
            </div>
            <div className="mnemonic-actions">
              <button
                className="mnemonic-action"
                type="button"
                onClick={() => {
                  void copyText(secret).then(() => setCopied(true))
                }}
              >
                {copied ? t('copied') : t('copy')}
              </button>
              <button
                className={`mnemonic-action mnemonic-shield${visible ? '' : ' is-on'}`}
                type="button"
                aria-label={t('privateKey')}
                aria-pressed={visible}
                onClick={() => setVisible(value => !value)}
              >
                <EyeIcon open={visible} />
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="safe-sub">{t('privateKeyLead')}</p>
            {pinMode ? (
              <PinPad
                value={pw}
                error={Boolean(err)}
                disabled={busy}
                onChange={value => {
                  setPw(value)
                  setErr('')
                  if (value.length === 4) void submit(value)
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
            {pinMode ? null : (
              <button className="lock-btn" type="button" disabled={busy || !pw} onClick={() => void submit()}>
                {t('view')}
              </button>
            )}
          </>
        )}
      </main>
    </div>
  )
}
