import { useEffect, useRef, useState } from 'react'
import { createSafe, hasSafe, isSafeUnlocked, unlockSafe } from '../lib/safe'
import { markVaultCeremonySatisfied, shouldSkipVaultCeremony } from '../lib/vaultTunnelSession'
import { recordUnlockFailure, recordUnlockSuccess } from '../lib/lockout'
import { useLockout } from '../components/useLockout'
import { useI18n } from '../components/I18nProvider'
import { VaultPage } from '../components/VaultChrome'
import PinPad from '../components/PinPad'
import { requestFaceId, type FaceIdResult } from '../lib/faceId'
import {
  enableSafeFaceUnlock,
  isSafeFaceUnlockEnabled,
  isSafePin8,
  isSixDigitPin,
  markSafePin8,
  readSafeFaceSecret,
  SAFE_PIN_LENGTH,
} from '../lib/safePin'
import {
  CEREMONY_PROGRESS_MS,
  INITIAL_CEREMONY,
  reduceCeremony,
  type CeremonyState,
} from '../lib/vaultCeremony'
import { markVaultFaceDone } from '../lib/vaultFace'
import { appendVaultLog } from '../lib/vaultLog'

type Props = {
  onBack: () => void
  onUnlock: () => void
  onOpenDrawer?: () => void
}

export default function SafeGate({ onBack, onUnlock, onOpenDrawer }: Props) {
  const { t } = useI18n()
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [faceNote, setFaceNote] = useState('')
  const [ceremony, setCeremony] = useState<CeremonyState>(INITIAL_CEREMONY)
  const [face, setFace] = useState<FaceIdResult | 'pending'>('pending')
  const [progress, setProgress] = useState(0)
  const exists = hasSafe()
  const pin8 = !exists || isSafePin8()
  const lockout = useLockout('safe')
  const status = exists ? (lockout.locked ? lockout.message : (err || lockout.message)) : err
  const faceSeq = useRef(0)
  const enteredRef = useRef(false)
  const onUnlockRef = useRef(onUnlock)

  useEffect(() => {
    onUnlockRef.current = onUnlock
  }, [onUnlock])

  const abortCeremony = () => {
    faceSeq.current += 1
    enteredRef.current = false
    setCeremony(reduceCeremony(ceremony, { type: 'cancel' }))
    setFace('pending')
    setProgress(0)
    setPw('')
    setConfirm('')
    setErr('')
    setFaceNote('')
    setBusy(false)
  }

  const enterVault = () => {
    if (enteredRef.current) return
    enteredRef.current = true
    markVaultCeremonySatisfied()
    appendVaultLog('enter')
    onUnlockRef.current()
  }

  const beginCeremony = () => {
    setCeremony(current => reduceCeremony(current, { type: 'password-ok' }))
  }

  const afterPasswordOk = () => {
    if (exists && shouldSkipVaultCeremony()) {
      enterVault()
      return
    }
    beginCeremony()
  }

  useEffect(() => {
    if (exists && isSafeUnlocked()) enterVault()
  }, [exists])

  const submit = async (value = pw, confirmValue = confirm) => {
    if (busy || !value || (exists && lockout.locked) || ceremony.step !== 'password') return
    if (pin8 && !isSixDigitPin(value)) {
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
        await unlockSafe(value)
        recordUnlockSuccess('safe')
        lockout.refresh()
        afterPasswordOk()
      } else {
        await createSafe(value)
        markSafePin8()
        beginCeremony()
      }
    } catch {
      if (exists) {
        recordUnlockFailure('safe')
        lockout.refresh()
        setErr(t('wrongPassword'))
      } else {
        setErr(t('createFailed'))
      }
      setPw('')
      setConfirm('')
    } finally {
      setBusy(false)
    }
  }

  const unlockWithFace = async () => {
    if (busy || !exists || lockout.locked || ceremony.step !== 'password') return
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
      await unlockSafe(secret)
      recordUnlockSuccess('safe')
      lockout.refresh()
      markVaultFaceDone()
      afterPasswordOk()
    } catch {
      recordUnlockFailure('safe')
      lockout.refresh()
      setFaceNote(t('faceFailed'))
    } finally {
      setBusy(false)
    }
  }

  const enableFace = async () => {
    if (!isSixDigitPin(pw) && exists) {
      setFaceNote(t('faceNeedPin'))
      return
    }
    const secret = exists ? pw : confirm || pw
    if (!isSixDigitPin(secret)) {
      setFaceNote(t('faceNeedPin'))
      return
    }
    setBusy(true)
    setFaceNote(t('facePending'))
    try {
      const result = await requestFaceId()
      if (result === 'ok') {
        enableSafeFaceUnlock(secret)
        markVaultFaceDone()
        setFaceNote(t('faceIdEnabled'))
        return
      }
      setFaceNote(result === 'unavailable' ? t('faceUnavailable') : t('faceFailed'))
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (ceremony.step !== 'face') return
    const id = ++faceSeq.current
    setFace('pending')
    void requestFaceId().then(result => {
      if (faceSeq.current !== id) return
      setFace(result)
      if (result === 'ok') {
        markVaultFaceDone()
        setCeremony(current => reduceCeremony(current, { type: 'face-ok' }))
      }
    })
    return () => {
      faceSeq.current += 1
    }
  }, [ceremony.step])

  useEffect(() => {
    if (ceremony.step !== 'progress' || ceremony.entered) return
    const started = Date.now()
    setProgress(0)
    const tick = window.setInterval(() => {
      const ratio = Math.min(1, (Date.now() - started) / CEREMONY_PROGRESS_MS)
      setProgress(ratio)
    }, 50)
    const done = window.setTimeout(() => {
      setProgress(1)
      setCeremony(current => reduceCeremony(current, { type: 'progress-done' }))
    }, CEREMONY_PROGRESS_MS)
    return () => {
      window.clearInterval(tick)
      window.clearTimeout(done)
    }
  }, [ceremony.step, ceremony.entered])

  useEffect(() => {
    if (!ceremony.entered) return
    enterVault()
  }, [ceremony.entered])

  const continueFace = () => {
    markVaultFaceDone()
    setCeremony(current => reduceCeremony(current, { type: 'face-ok' }))
  }

  const retryFace = () => {
    const id = ++faceSeq.current
    setFace('pending')
    void requestFaceId().then(result => {
      if (faceSeq.current !== id) return
      setFace(result)
      if (result === 'ok') {
        markVaultFaceDone()
        setCeremony(current => reduceCeremony(current, { type: 'face-ok' }))
      }
    })
  }

  const onHeaderBack = () => {
    if (ceremony.step === 'password') {
      onBack()
      return
    }
    abortCeremony()
  }

  return (
    <VaultPage
      title={t('vaultTitle')}
      onBack={onHeaderBack}
      backLabel={t('back')}
      className="safe-gate-page"
      watermark
      trailing={onOpenDrawer ? (
        <button type="button" className="vault-top-menu" onClick={onOpenDrawer} aria-label={t('openMenu')}>
          ☰
        </button>
      ) : null}
    >
      <main className="sub-body safe-gate">
        <ol className="vault-ceremony-steps" aria-label={t('vaultCeremony')}>
          <li className={ceremony.step === 'password' ? 'is-on' : 'is-done'}>
            {t('ceremonyStepPassword')}
          </li>
          <li className={ceremony.step === 'face' ? 'is-on' : ceremony.step === 'progress' ? 'is-done' : ''}>
            {t('ceremonyStepFace')}
          </li>
          <li className={ceremony.step === 'progress' ? 'is-on' : ''}>
            {t('ceremonyStepProgress')}
          </li>
        </ol>

        {ceremony.step === 'password' ? (
          <>
            <p className="safe-sub">{t('isolatedVault')}</p>
            <p className="vault-copy-line">{t('copyIndependentSeed')}</p>
            {pin8 ? (
              <>
                <p className="safe-sub">
                  {exists
                    ? (confirm ? t('safePinLeadUnlock') : t('enterSafePin'))
                    : (pw.length === SAFE_PIN_LENGTH ? t('safePinLeadConfirm') : t('safePinLeadSet'))}
                </p>
                {lockout.locked ? (
                  <div className="safe-lockout" role="status" data-testid="safe-lockout">
                    <p className="safe-lockout-title">{t('safeLocked')}</p>
                    <p className="safe-lockout-timer" data-testid="safe-lockout-timer">{lockout.message}</p>
                  </div>
                ) : (
                  <>
                    {!exists && pw.length === SAFE_PIN_LENGTH ? (
                      <PinPad
                        length={SAFE_PIN_LENGTH}
                        value={confirm}
                        error={Boolean(status)}
                        disabled={busy}
                        onChange={value => {
                          setErr('')
                          setConfirm(value)
                          if (value.length === SAFE_PIN_LENGTH) void submit(pw, value)
                        }}
                      />
                    ) : (
                      <PinPad
                        length={SAFE_PIN_LENGTH}
                        value={pw}
                        error={Boolean(status)}
                        disabled={busy || (exists && lockout.locked)}
                        onChange={value => {
                          setErr('')
                          setPw(value)
                          if (value.length === SAFE_PIN_LENGTH && exists) void submit(value)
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
                        disabled={busy || pw.length !== SAFE_PIN_LENGTH}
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
          </>
        ) : null}

        {ceremony.step === 'face' ? (
          <div className="vault-ceremony-panel" data-ceremony="face">
            <p className="vault-ceremony-kicker">{t('ceremonyStepFace')}</p>
            {face === 'pending' ? <p className="safe-sub">{t('facePending')}</p> : null}
            {face === 'unavailable' ? <p className="safe-sub">{t('faceUnavailable')}</p> : null}
            {face === 'failed' ? <p className="safe-sub">{t('faceFailed')}</p> : null}
            {face === 'unavailable' ? (
              <button type="button" className="lock-btn" onClick={continueFace}>
                {t('faceContinue')}
              </button>
            ) : null}
            {face === 'failed' ? (
              <button type="button" className="lock-btn" onClick={retryFace}>
                {t('retry')}
              </button>
            ) : null}
            <button type="button" className="vault-cancel" onClick={abortCeremony}>
              {t('cancel')}
            </button>
          </div>
        ) : null}

        {ceremony.step === 'progress' ? (
          <div className="vault-ceremony-panel" data-ceremony="progress">
            <p className="vault-ceremony-kicker">{t('independentSeed')}</p>
            <div className="vault-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              <span className="vault-progress-bar" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <button type="button" className="vault-cancel" onClick={abortCeremony}>
              {t('cancel')}
            </button>
          </div>
        ) : null}

        <ul className="vault-copy-list">
          <li>{t('copyLocalKey')}</li>
          <li>{t('copyEncryptedBackup')}</li>
          <li>{t('copyRevocable')}</li>
        </ul>
      </main>
    </VaultPage>
  )
}
