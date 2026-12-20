import { useRef, useState } from 'react'
import { EXPIRY_TIERS, canSelectExpiry, type ExpiryId } from '../lib/check'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'

type Props = {
  subscribed: boolean
  selected: ExpiryId | null
  onSelect: (id: ExpiryId) => void
  onBack: () => void
  onSubscribe: () => void
  onNext: () => void
}

function ClockIcon() {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 8v4.5l2.5 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function WeekIcon() {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 3.5v3M16 3.5v3M4 9.5h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function MonthIcon() {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M8 13.5h3M13 13.5h3M8 17h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

const ICONS = {
  '24h': ClockIcon,
  '7d': WeekIcon,
  '30d': MonthIcon,
} as const

export default function CheckExpiry({ subscribed, selected, onSelect, onBack, onSubscribe, onNext }: Props) {
  const { t } = useI18n()
  const [hint, setHint] = useState(false)
  const refs = useRef<Partial<Record<ExpiryId, HTMLButtonElement | null>>>({})
  const picked = EXPIRY_TIERS.find(tier => tier.id === selected)
  const canNext = picked != null && canSelectExpiry(picked.pro, subscribed)

  const shake = (id: ExpiryId) => {
    const el = refs.current[id]
    if (!el) return
    el.classList.remove('is-shake')
    void el.offsetWidth
    el.classList.add('is-shake')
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
            className={`check-dot${i === 1 ? ' is-on' : ''}`}
            aria-current={i === 1 ? 'step' : undefined}
            aria-label={t('stepN', { n: i + 1 })}
          />
        ))}
      </div>

      <div className="check-expiry-stage">
        <p className="check-kicker">{t('expiry')}</p>
        <div className="check-tiers" role="radiogroup" aria-label={t('expiry')}>
          {EXPIRY_TIERS.map(tier => {
            const Icon = ICONS[tier.id]
            const on = selected === tier.id
            return (
              <button
                key={tier.id}
                type="button"
                role="radio"
                aria-checked={on}
                ref={el => { refs.current[tier.id] = el }}
                className={`check-tier${tier.pro ? ' is-pro' : ''}${on ? ' is-on' : ''}`}
                onClick={() => {
                  if (!canSelectExpiry(tier.pro, subscribed)) {
                    setHint(true)
                    shake(tier.id)
                    return
                  }
                  setHint(false)
                  onSelect(tier.id)
                }}
              >
                {tier.pro ? <span className="check-tier-badge">PRO</span> : null}
                <span className="check-tier-icon"><Icon /></span>
                <span className="check-tier-name">{t(tier.nameKey)}</span>
                <span className="check-tier-brief">{t(tier.briefKey)}</span>
              </button>
            )
          })}
        </div>
        {hint ? (
          <p className="check-expiry-hint">
            {t('subscribeProExpiry')}
            <button type="button" className="check-expiry-view" onClick={onSubscribe}>{t('view')}</button>
          </p>
        ) : null}
        <p className="check-expiry-note">{t('expiryRefund')}</p>
      </div>

      <div className="check-footer">
        <button
          type="button"
          className="check-next"
          disabled={!canNext}
          onClick={() => { if (canNext) onNext() }}
        >
          {t('next')}
        </button>
      </div>
    </div>
  )
}
