import { useEffect, useRef, useState } from 'react'
import {
  EXPIRY_TIERS,
  NETWORK_FEE_LABEL,
  PAYABLE_FEE_LABEL,
  claimLabel,
  type CheckAsset,
  type ClaimMethod,
  type ExpiryId,
} from '../lib/check'
import { requestFaceId, type FaceIdResult } from '../lib/faceId'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'

type Props = {
  amount: string
  asset: CheckAsset
  expiry: ExpiryId | null
  method: ClaimMethod
  onBack: () => void
  onDone: () => void
  onIssued: () => void
}

type Phase = 'form' | 'verify' | 'signing' | 'success'

function CheckMark() {
  return (
    <svg className="check-mark" viewBox="0 0 64 64" width={88} height={88} aria-hidden>
      <circle className="check-mark-ring" cx="32" cy="32" r="28" />
      <path className="check-mark-tick" d="M18 33.5l9.5 9.5L46 23" />
    </svg>
  )
}

export default function CheckConfirm({ amount, asset, expiry, method, onBack, onDone, onIssued }: Props) {
  const { t } = useI18n()
  const [phase, setPhase] = useState<Phase>('form')
  const [verify, setVerify] = useState<FaceIdResult | 'pending'>('pending')
  const [netErr, setNetErr] = useState(false)
  const seq = useRef(0)
  const onIssuedRef = useRef(onIssued)

  useEffect(() => {
    onIssuedRef.current = onIssued
  }, [onIssued])

  useEffect(() => () => { seq.current += 1 }, [])

  useEffect(() => {
    if (phase !== 'signing') return
    let settled = false
    const fail = () => {
      if (settled) return
      settled = true
      setNetErr(true)
      setPhase('form')
    }
    const pass = () => {
      if (settled) return
      if (navigator.onLine === false) {
        fail()
        return
      }
      settled = true
      onIssuedRef.current()
      setPhase('success')
    }
    window.addEventListener('offline', fail)
    const timer = window.setTimeout(pass, 2000)
    return () => {
      settled = true
      window.clearTimeout(timer)
      window.removeEventListener('offline', fail)
    }
  }, [phase])

  const expiryTier = EXPIRY_TIERS.find(tier => tier.id === expiry)
  const expiryName = expiryTier ? t(expiryTier.nameKey) : ''

  const begin = () => {
    const id = ++seq.current
    setNetErr(false)
    setVerify('pending')
    setPhase('verify')
    void requestFaceId().then(result => {
      if (seq.current !== id) return
      if (result === 'ok') {
        if (navigator.onLine === false) {
          setNetErr(true)
          setPhase('form')
          return
        }
        setPhase('signing')
        return
      }
      setVerify(result)
    })
  }

  const share = async () => {
    const payload = { title: t('checkIssued'), text: `${amount} ${asset}` }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(payload)
      } catch {
        /* dismissed */
      }
      return
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(payload.text)
      } catch {
        /* clipboard blocked */
      }
    }
  }

  if (phase === 'signing') {
    return (
      <div className="check-sign" role="status">
        <div className="check-spinner" aria-hidden />
        <p>{t('signing')}</p>
      </div>
    )
  }

  if (phase === 'success') {
    return (
      <div className="check-success">
        <CheckMark />
        <p className="check-success-title">{t('checkIssued')}</p>
        <p className="check-success-amt">{amount} {asset}</p>
        <div className="check-success-actions">
          <button type="button" className="check-success-btn" onClick={() => void share()}>{t('share')}</button>
          <button type="button" className="check-success-btn is-gold" onClick={onDone}>{t('done')}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="subpage check-create">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('createCheck')}</h1>
      </header>

      <div className="check-steps" role="list" aria-label={t('checkSteps')}>
        {[0, 1, 2, 3].map(i => (
          <span
            key={i}
            role="listitem"
            className={`check-dot${i === 3 ? ' is-on' : ''}`}
            aria-current={i === 3 ? 'step' : undefined}
            aria-label={t('stepN', { n: i + 1 })}
          />
        ))}
      </div>

      <div className="check-expiry-stage">
        <p className="check-kicker">{t('confirm')}</p>
        <div className="check-rows">
          <div className="check-row check-row-amt">
            <span>{t('amount')}</span>
            <strong>{amount}</strong>
          </div>
          <div className="check-row">
            <span>{t('asset')}</span>
            <span>{asset}</span>
          </div>
          <div className="check-row">
            <span>{t('expiry')}</span>
            <span className="check-row-stack">
              <span>{expiryName}</span>
              <span className="check-row-note">{t('startsAtIssue')}</span>
            </span>
          </div>
          <div className="check-row">
            <span>{t('claimMethod')}</span>
            <span>{t(claimLabel(method))}</span>
          </div>
          <div className="check-row">
            <span>{t('networkFee')}</span>
            <span>{NETWORK_FEE_LABEL}</span>
          </div>
          <div className="check-row">
            <span>{t('feeDue')}</span>
            <span>{PAYABLE_FEE_LABEL}</span>
          </div>
        </div>
        {netErr ? <p className="check-net-err">{t('networkInterrupted')}</p> : null}
      </div>

      <div className="check-footer">
        <button type="button" className="check-next" onClick={begin}>{t('confirmIssue')}</button>
      </div>

      {phase === 'verify' ? (
        <div className="check-face" role="dialog" aria-modal="true" aria-label="Face ID">
          <div className="check-face-card">
            <svg className="check-face-icon" viewBox="0 0 64 64" width={64} height={64} aria-hidden>
              <rect x="8" y="8" width="48" height="48" rx="14" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M22 26v4M42 26v4M24 42c2.4 2.4 5 3.6 8 3.6S37.6 44.4 40 42" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <p className="check-face-title">Face ID</p>
            {verify === 'pending' ? <p className="check-face-msg">{t('facePending')}</p> : null}
            {verify === 'unavailable' ? <p className="check-face-msg">{t('faceUnavailable')}</p> : null}
            {verify === 'failed' ? <p className="check-face-msg">{t('faceFailed')}</p> : null}
            {verify === 'pending' ? null : (
              <button type="button" className="check-next" onClick={begin}>{t('retry')}</button>
            )}
            <button type="button" className="check-face-cancel" onClick={() => setPhase('form')}>{t('cancel')}</button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
