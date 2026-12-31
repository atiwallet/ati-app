import { useMemo, useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import SharedKeyGate from '../components/SharedKeyGate'
import { useI18n } from '../components/I18nProvider'
import {
  SHARED_KEY_COMBOS,
  canCommitSharedKey,
  comboById,
  comboId,
  isUnanimous,
  loadSharedKey,
  makeSignerId,
  policiesEqual,
  saveSharedKey,
  thresholdMet,
  type SharedKeyPolicy,
  type SharedKeyRole,
  type SharedKeySigner,
} from '../lib/sharedKey'
import { sharedKeyComboAllowed } from '../lib/subscription'

const ROLE_KEY: Record<SharedKeyRole, 'sharedKeyDevice' | 'sharedKeyGuardian' | 'sharedKeyAti'> = {
  device: 'sharedKeyDevice',
  guardian: 'sharedKeyGuardian',
  ati: 'sharedKeyAti',
}

const ROLES: SharedKeyRole[] = ['device', 'guardian', 'ati']

function blankSigners(n: number, previous: SharedKeySigner[]): SharedKeySigner[] {
  return Array.from({ length: n }, (_, index) => previous[index] ?? { id: makeSignerId(), role: 'device' })
}

export default function SharedKeySettings({ onBack }: { onBack: () => void }) {
  const { t } = useI18n()
  const [saved, setSaved] = useState<SharedKeyPolicy | null>(() => loadSharedKey())
  const [combo, setCombo] = useState(() => (saved ? comboId(saved) : ''))
  const [signers, setSigners] = useState<SharedKeySigner[]>(() => saved?.signers ?? [])
  const [approved, setApproved] = useState<string[]>([])
  const [pending, setPending] = useState(false)
  const [err, setErr] = useState('')

  const selected = comboById(combo)
  const draft = useMemo<SharedKeyPolicy | null>(() => {
    if (!selected || signers.length !== selected.n) return null
    return { n: selected.n, m: selected.m, signers }
  }, [selected, signers])

  const pickCombo = (id: string) => {
    if (!sharedKeyComboAllowed(id)) return
    const next = comboById(id)
    if (!next) return
    setCombo(id)
    setSigners(current => blankSigners(next.n, current))
    setPending(false)
    setApproved([])
    setErr('')
  }

  const setRole = (index: number, role: SharedKeyRole) => {
    setSigners(current => current.map((signer, i) => (i === index ? { ...signer, role } : signer)))
    setPending(false)
    setApproved([])
    setErr('')
  }

  const commit = () => {
    if (!draft) {
      setErr(t('sharedKeyNeedSigners'))
      return
    }
    if (saved && !policiesEqual(saved, draft) && !thresholdMet(saved, approved)) {
      setPending(true)
      setErr('')
      return
    }
    if (!canCommitSharedKey(saved, draft, approved)) {
      setPending(true)
      setErr(t('sharedKeyNeedThreshold'))
      return
    }
    const next = saveSharedKey(draft)
    setSaved(next)
    setSigners(next.signers)
    setPending(false)
    setApproved([])
    setErr('')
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
        <h1 className="sub-title">{t('sharedKey')}</h1>
      </header>
      <main className="sub-body settings-body">
        <p className="settings-hint">{t('sharedKeyLead')}</p>
        <div className="shared-key-combos" role="listbox" aria-label={t('sharedKey')}>
          {SHARED_KEY_COMBOS.map(item => {
            const locked = !sharedKeyComboAllowed(item.id)
            return (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={combo === item.id}
              aria-disabled={locked}
              disabled={locked}
              className={`shared-key-combo${combo === item.id ? ' is-selected' : ''}${locked ? ' is-locked' : ''}`}
              data-testid={`shared-key-combo-${item.id.replace('/', '-')}`}
              onClick={() => pickCombo(item.id)}
            >
              {locked ? <span className="shared-key-lock" aria-hidden>🔒</span> : null}
              {item.id}
            </button>
            )
          })}
        </div>
        {selected ? (
          <p className="settings-hint" data-testid="shared-key-rule">
            {t('sharedKeyRule', { m: selected.m })}
          </p>
        ) : null}
        {selected && isUnanimous(selected) ? (
          <p className="shared-key-warn" data-testid="shared-key-warn">
            {t('sharedKeyUnanimous')}
          </p>
        ) : null}
        {selected ? (
          <div className="shared-key-slots">
            {signers.map((signer, index) => (
              <label key={signer.id} className="settings-row">
                <span className="settings-row-label">{t('sharedKeySigner', { n: index + 1 })}</span>
                <select
                  className="settings-select"
                  value={signer.role}
                  aria-label={t('sharedKeySigner', { n: index + 1 })}
                  data-testid={`shared-key-role-${index}`}
                  onChange={e => setRole(index, e.target.value as SharedKeyRole)}
                >
                  {ROLES.map(role => (
                    <option key={role} value={role}>{t(ROLE_KEY[role])}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        ) : null}
        {pending && saved ? (
          <SharedKeyGate
            policy={saved}
            approved={approved}
            onApproved={setApproved}
            lead={t('sharedKeyChangeLead', { m: saved.m })}
          />
        ) : null}
        {err ? <p className="poison-warning" role="alert">{err}</p> : null}
        <button
          className="lock-btn"
          type="button"
          data-testid="shared-key-save"
          disabled={!draft || (pending && saved ? !thresholdMet(saved, approved) : false)}
          onClick={commit}
        >
          {t('save')}
        </button>
      </main>
    </div>
  )
}
