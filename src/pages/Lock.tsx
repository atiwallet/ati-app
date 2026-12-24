import { useState } from 'react'
import PinPad from '../components/PinPad'
import LanguagePicker from '../components/LanguagePicker'
import { useI18n } from '../components/I18nProvider'
import { useLockout } from '../components/useLockout'
import { lockoutMessage, recordUnlockFailure, recordUnlockSuccess } from '../lib/lockout'
import { isPinMode } from '../lib/pin'

export default function Lock({
  onUnlock,
  onRestoreMnemonic,
  onWatchLogin,
}: {
  onUnlock: (pw: string) => Promise<void>
  onRestoreMnemonic?: () => void
  onWatchLogin?: () => void
}) {
  const { t } = useI18n()
  const pinMode = isPinMode()
  const lockout = useLockout('main')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const status = lockout.message

  const submit = async (value = pw) => {
    if (busy || !value || lockout.locked) return
    setBusy(true)
    try {
      await onUnlock(value)
      recordUnlockSuccess('main')
      lockout.refresh()
    } catch {
      recordUnlockFailure('main')
      lockout.refresh()
      setPw('')
    } finally {
      setBusy(false)
    }
  }

  if (!pinMode) {
    return (
      <div className="lock">
        <div className="lang-picker-entry">
          <LanguagePicker compact />
        </div>
        <div className="lock-watermark" aria-hidden>
          <img src="/entry_arms.svg" alt="" draggable={false} />
        </div>
        <div className="lock-inner">
          <div className="lock-brand">ATI</div>
          <input
            className={`lock-input${status ? ' is-err' : ''}`}
            type="password"
            value={pw}
            disabled={busy || lockout.locked}
            onChange={e => setPw(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') void submit() }}
            placeholder={t('password')}
            autoComplete="current-password"
          />
          {status ? <div className="lock-err">{status}</div> : null}
          <button className="lock-btn" type="button" disabled={busy || lockout.locked || !pw} onClick={() => void submit()}>
            {t('unlock')}
          </button>
          {onRestoreMnemonic ? (
            <button className="create-mode-toggle lock-restore" type="button" onClick={onRestoreMnemonic}>
              {t('loginWithMnemonic')}
            </button>
          ) : null}
          {onWatchLogin ? (
            <button className="create-mode-toggle lock-restore" type="button" onClick={onWatchLogin}>
              {t('loginWatchWallet')}
            </button>
          ) : null}
          <button
            className="lock-reset"
            type="button"
            onClick={() => {
              localStorage.clear()
              location.reload()
            }}
          >
            {t('resetWallet')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="pin-screen">
      <header className="pin-top">
        <span className="pin-back is-ghost" aria-hidden />
        <h1>{t('unlockWallet')}</h1>
        <LanguagePicker compact />
      </header>
      <div className="lock-watermark" aria-hidden>
        <img src="/entry_arms.svg" alt="" draggable={false} />
      </div>
      <div className="pin-body">
        <h2 className="pin-heading">{t('enterPin')}</h2>
        <p className="pin-lead">{lockout.locked ? lockoutMessage('main', Date.now(), t) : t('pinLeadUnlock')}</p>
        <PinPad
          value={pw}
          error={Boolean(status)}
          disabled={busy || lockout.locked}
          onChange={value => {
            if (lockout.locked) return
            setPw(value)
            if (value.length === 4) void submit(value)
          }}
        />
        {status && !lockout.locked ? <div className="lock-err pin-err">{status}</div> : null}
      </div>
      <p className="pin-foot">{t('keepPasswordSafe')}</p>
      {onRestoreMnemonic ? (
        <button className="create-mode-toggle pin-restore" type="button" onClick={onRestoreMnemonic}>
          {t('loginWithMnemonic')}
        </button>
      ) : null}
      {onWatchLogin ? (
        <button className="create-mode-toggle pin-restore" type="button" onClick={onWatchLogin}>
          {t('loginWatchWallet')}
        </button>
      ) : null}
      <button
        className="lock-reset pin-reset"
        type="button"
        onClick={() => {
          localStorage.clear()
          location.reload()
        }}
      >
        {t('resetWallet')}
      </button>
    </div>
  )
}
