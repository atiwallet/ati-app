import { useEffect, useState } from 'react'
import PinPad from '../components/PinPad'
import { VaultPage } from '../components/VaultChrome'
import { useI18n } from '../components/I18nProvider'
import { copyText } from '../lib/clipboard'
import { isSafeUnlocked, readSafePrivateKey } from '../lib/safe'
import { isSafePin8, SAFE_PIN_LENGTH } from '../lib/safePin'

type Props = {
  onBack: () => void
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

export default function VaultPrivateKey({ onBack }: Props) {
  const { t } = useI18n()
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [secret, setSecret] = useState('')
  const [visible, setVisible] = useState(false)
  const [copied, setCopied] = useState(false)
  const pin8 = isSafePin8()

  useEffect(() => {
    if (!isSafeUnlocked()) return
    void readSafePrivateKey('').then(key => {
      setSecret(key)
      setPw('')
      setVisible(false)
    }).catch(() => {})
  }, [])

  const submit = async (value = pw) => {
    if (busy || !value) return
    setBusy(true)
    setErr('')
    try {
      const key = await readSafePrivateKey(value)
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
    <VaultPage title={t('exportVaultPrivateKey')} onBack={onBack} backLabel={t('back')}>
      <main className="sub-body safe-gate">
        {secret ? (
          <>
            <p className="safe-sub">{t('vaultPrivateKeyLead')}</p>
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
            <p className="safe-sub">{t('vaultPrivateKeyLead')}</p>
            {pin8 ? (
              <PinPad
                length={SAFE_PIN_LENGTH}
                value={pw}
                error={Boolean(err)}
                disabled={busy}
                onChange={value => {
                  setPw(value)
                  setErr('')
                  if (value.length === SAFE_PIN_LENGTH) void submit(value)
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
            {pin8 ? null : (
              <button className="lock-btn" type="button" disabled={busy || !pw} onClick={() => void submit()}>
                {t('view')}
              </button>
            )}
          </>
        )}
      </main>
    </VaultPage>
  )
}
