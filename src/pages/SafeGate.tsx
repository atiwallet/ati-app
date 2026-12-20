import { useState } from 'react'
import { createSafe, hasSafe, unlockSafe } from '../lib/safe'
import { recordUnlockFailure, recordUnlockSuccess } from '../lib/lockout'
import { useLockout } from '../components/useLockout'
import { useI18n } from '../components/I18nProvider'
import PinPad from '../components/PinPad'
import { requestFaceId } from '../lib/faceId'
import {
  enableSafeFaceUnlock,
  isEightDigitPin,
  isSafeFaceUnlockEnabled,
  isSafePin8,
  markSafePin8,
  readSafeFaceSecret,
} from '../lib/safePin'

type Props = {
  onBack: () => void
  onUnlock: () => void
}

export default function SafeGate({ onBack, onUnlock }: Props) {
  const { t } = useI18n()
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [faceNote, setFaceNote] = useState('')
  const exists = hasSafe()
  const pin8 = !exists || isSafePin8()
  const lockout = useLockout('safe')
  const status = exists ? (lockout.locked ? lockout.message : (err || lockout.message)) : err

  const finishUnlock = async (secret: string) => {
    await unlockSafe(secret)
    recordUnlockSuccess('safe')
    lockout.refresh()
    onUnlock()
  }

  const submit = async (value = pw, confirmValue = confirm) => {
    if (busy || !value || (exists && lockout.locked)) return
    if (pin8 && !isEightDigitPin(value)) {
      setErr(t('safePinInvalid'))
      return
    }
    if (!exists && value !== confirmValue) {
      setErr(t('passwordsMismatch'))
      setConfirm('')
      setPw('')
      return
    }
    setBusy(true)
    setErr('')
    try {
      if (exists) {
        await finishUnlock(value)
      } else {
        await createSafe(value)
        markSafePin8()
        onUnlock()
      }
    } catch {
      if (exists) {
        recordUnlockFailure('safe')
        lockout.refresh()
        setErr(t('wrongPassword'))
      }
      setPw('')
      setConfirm('')
    } finally {
      setBusy(false)
    }
  }

  const unlockWithFace = async () => {
    if (busy || !exists || lockout.locked) return
    setBusy(true)
    setFaceNote(t('facePending'))
    setErr('')
    try {
      const result = await requestFaceId()
      if (result === 'unavailable') {
        setFaceNote(t('faceUnavailable'))
        return
      }
      if (result !== 'ok') {
        setFaceNote(t('faceFailed'))
        return
      }
      const secret = readSafeFaceSecret()
      if (!secret) {
        setFaceNote(t('faceNeedPin'))
        return
      }
      await finishUnlock(secret)
    } catch {
      recordUnlockFailure('safe')
      lockout.refresh()
      setFaceNote(t('faceFailed'))
    } finally {
      setBusy(false)
    }
  }

  const enableFace = async () => {
    if (!isEightDigitPin(pw) && exists) {
      setFaceNote(t('faceNeedPin'))
      return
    }
    const secret = exists ? pw : confirm || pw
    if (!isEightDigitPin(secret)) {
      setFaceNote(t('faceNeedPin'))
      return
    }
    setBusy(true)
    setFaceNote(t('facePending'))
    try {
      const result = await requestFaceId()
      if (result === 'ok') {
        enableSafeFaceUnlock(secret)
        setFaceNote(t('faceIdEnabled'))
        return
      }
      setFaceNote(result === 'unavailable' ? t('faceUnavailable') : t('faceFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="subpage safe-gate-page">
      <div className="vault-watermark" aria-hidden>
        <img src="/vault_garuda.png" alt="" draggable={false} />
      </div>
      <header className="sub-top">
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('quantumTunnel')}</h1>
      </header>
      <main className="sub-body safe-gate">
        <p className="safe-sub">{t('isolatedVault')}</p>
        {pin8 ? (
          <>
            <p className="safe-sub">
              {exists
                ? (confirm ? t('safePinLeadUnlock') : t('enterSafePin'))
                : (pw.length === 8 ? t('safePinLeadConfirm') : t('safePinLeadSet'))}
            </p>
            {lockout.locked ? (
              <div className="safe-lockout" role="status" data-testid="safe-lockout">
                <p className="safe-lockout-title">{t('safeLocked')}</p>
                <p className="safe-lockout-timer" data-testid="safe-lockout-timer">{lockout.message}</p>
              </div>
            ) : (
              <>
                {!exists && pw.length === 8 ? (
                  <PinPad
                    length={8}
                    value={confirm}
                    error={Boolean(status)}
                    disabled={busy}
                    onChange={value => {
                      setErr('')
                      setConfirm(value)
                      if (value.length === 8) void submit(pw, value)
                    }}
                  />
                ) : (
                  <PinPad
                    length={8}
                    value={pw}
                    error={Boolean(status)}
                    disabled={busy || (exists && lockout.locked)}
                    onChange={value => {
                      setErr('')
                      setPw(value)
                      if (value.length === 8) {
                        if (exists) void submit(value)
                      }
                    }}
                  />
                )}
                {exists ? (
                  <button
                    className="lock-btn safe-face-btn"
                    type="button"
                    disabled={busy || lockout.locked}
                    onClick={() => void unlockWithFace()}
                  >
                    {t('useFaceId')}
                  </button>
                ) : (
                  <button
                    className="gate-text-btn"
                    type="button"
                    disabled={busy || pw.length !== 8}
                    onClick={() => void enableFace()}
                  >
                    {t('enableFaceId')}
                  </button>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <input
              className={`lock-input${status ? ' is-err' : ''}`}
              type="password"
              value={pw}
              disabled={busy || (exists && lockout.locked)}
              onChange={e => {
                setErr('')
                setPw(e.target.value)
              }}
              onKeyDown={e => { if (e.key === 'Enter') void submit() }}
              placeholder={exists ? t('enterVaultPassword') : t('setVaultPassword')}
              autoComplete={exists ? 'current-password' : 'new-password'}
            />
            {exists ? null : (
              <input
                className={`lock-input${status ? ' is-err' : ''}`}
                style={{ marginTop: 12 }}
                type="password"
                value={confirm}
                disabled={busy}
                onChange={e => {
                  setErr('')
                  setConfirm(e.target.value)
                }}
                onKeyDown={e => { if (e.key === 'Enter') void submit() }}
                placeholder={t('confirmVaultPassword')}
                autoComplete="new-password"
              />
            )}
            <button
              className="lock-btn"
              type="button"
              disabled={busy || !pw || (!exists && !confirm) || (exists && lockout.locked)}
              onClick={() => void submit()}
            >
              {exists ? t('unlock') : t('create')}
            </button>
          </>
        )}
        {status && !lockout.locked ? <div className="lock-err">{status}</div> : null}
        {faceNote ? <p className="safe-sub">{faceNote}</p> : null}
        {exists && isSafeFaceUnlockEnabled() ? <p className="safe-sub">{t('faceIdEnabled')}</p> : null}
      </main>
    </div>
  )
}
