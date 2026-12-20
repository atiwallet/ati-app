import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { clipNote, placeholderClaim, type ClaimMethod } from '../lib/check'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'

type Props = {
  subscribed: boolean
  method: ClaimMethod
  onMethod: (method: ClaimMethod) => void
  note: string
  onNote: (note: string) => void
  token: string
  onBack: () => void
  onNext: () => void
}

function LinkIcon() {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M10 13a5 5 0 0 0 7.07.07l1.42-1.42a5 5 0 0 0-7.07-7.07L10 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 11a5 5 0 0 0-7.07-.07L5.5 12.35a5 5 0 0 0 7.07 7.07L14 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function ScanIcon() {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M7 12h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export default function CheckClaim({ subscribed, method, onMethod, note, onNote, token, onBack, onNext }: Props) {
  const { t } = useI18n()
  const link = placeholderClaim(token)
  const [qr, setQr] = useState<string | null>(null)

  useEffect(() => {
    if (method !== 'scan') return
    let alive = true
    QRCode.toDataURL(link, {
      width: 200,
      margin: 1,
      color: { dark: '#1A1A1A', light: '#EDE9DE' },
    }).then(url => {
      if (alive) setQr(url)
    }).catch(() => {
      if (alive) setQr(null)
    })
    return () => { alive = false }
  }, [method, link])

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
            className={`check-dot${i === 2 ? ' is-on' : ''}`}
            aria-current={i === 2 ? 'step' : undefined}
            aria-label={t('stepN', { n: i + 1 })}
          />
        ))}
      </div>

      <div className="check-expiry-stage">
        <p className="check-kicker">{t('claimMethod')}</p>
        <div className="check-tiers" role="radiogroup" aria-label={t('claimMethod')}>
          <button
            type="button"
            role="radio"
            aria-checked={method === 'link'}
            className={`check-tier check-claim-card${method === 'link' ? ' is-on' : ''}`}
            onClick={() => onMethod('link')}
          >
            <span className="check-tier-icon"><LinkIcon /></span>
            <span className="check-claim-copy">
              <span className="check-tier-name">{t('exclusiveLink')}</span>
              <span className="check-claim-sub">{t('exclusiveLinkCopy')}</span>
            </span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={method === 'scan'}
            className={`check-tier check-claim-card${method === 'scan' ? ' is-on' : ''}`}
            onClick={() => onMethod('scan')}
          >
            <span className="check-tier-icon"><ScanIcon /></span>
            <span className="check-claim-copy">
              <span className="check-tier-name">{t('scanInPerson')}</span>
              <span className="check-claim-sub">{t('scanInPersonCopy')}</span>
            </span>
          </button>
        </div>

        {method === 'link' ? (
          <p className="check-claim-hold">{link}</p>
        ) : (
          <div className="check-claim-qr">
            <div className="safe-qr-wrap">
              <span className="safe-corner safe-corner-tl" aria-hidden />
              <span className="safe-corner safe-corner-tr" aria-hidden />
              <span className="safe-corner safe-corner-bl" aria-hidden />
              <span className="safe-corner safe-corner-br" aria-hidden />
              {qr ? (
                <img className="safe-qr" src={qr} alt={t('placeholderQr')} width={200} height={200} />
              ) : (
                <div className="safe-qr safe-qr-empty" />
              )}
            </div>
            <p className="check-claim-caption">{t('placeholderQrNote')}</p>
          </div>
        )}

        <div className={`check-note${subscribed ? '' : ' is-locked'}`}>
          <div className="check-note-head">
            <span>{t('note')}</span>
            <span className="check-note-opt">{t('optional')}</span>
            {subscribed ? (
              <span className="check-note-count">{[...note].length}/30</span>
            ) : (
              <span className="check-note-badge">PRO</span>
            )}
          </div>
          <input
            className="check-note-input"
            value={subscribed ? note : ''}
            maxLength={30}
            disabled={!subscribed}
            readOnly={!subscribed}
            placeholder={subscribed ? t('noteMax') : ''}
            aria-label={t('note')}
            onChange={e => {
              if (!subscribed) return
              onNote(clipNote(e.target.value))
            }}
          />
        </div>
      </div>

      <div className="check-footer">
        <button type="button" className="check-next" onClick={onNext}>
          {t('next')}
        </button>
      </div>
    </div>
  )
}
