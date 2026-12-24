import { useState } from 'react'
import { useI18n } from './I18nProvider'
import { Shield, PlusBadge } from './Icons'
import { hasDecoy } from '../lib/decoy'
import {
  loadDefenseToggle,
  saveDefenseToggle,
  type DefenseToggleKey,
} from '../lib/defenseSettings'
import { loadPro } from '../lib/ui'

type ToggleRow = {
  key: DefenseToggleKey
  titleKey: 'defenseSafeSend' | 'defenseScamProtection' | 'defenseSwapProtection' | 'defenseSwapControl' | 'defensePrioritySupport'
  descKey:
    | 'defenseSafeSendDesc'
    | 'defenseScamProtectionDesc'
    | 'defenseSwapProtectionDesc'
    | 'defenseSwapControlDesc'
    | 'defensePrioritySupportDesc'
}

const DEFENSE_ROWS: ToggleRow[] = [
  { key: 'safeSend', titleKey: 'defenseSafeSend', descKey: 'defenseSafeSendDesc' },
  { key: 'scamProtection', titleKey: 'defenseScamProtection', descKey: 'defenseScamProtectionDesc' },
  { key: 'swapProtection', titleKey: 'defenseSwapProtection', descKey: 'defenseSwapProtectionDesc' },
]

const ADVANCED_ROWS: ToggleRow[] = [
  { key: 'swapControl', titleKey: 'defenseSwapControl', descKey: 'defenseSwapControlDesc' },
  { key: 'prioritySupport', titleKey: 'defensePrioritySupport', descKey: 'defensePrioritySupportDesc' },
]

type Props = {
  onSubscribe: () => void
  onRobberyAdd: () => void
  variant?: 'sheet' | 'settings'
}

export default function MoreDefensePanel({ onSubscribe, onRobberyAdd, variant = 'sheet' }: Props) {
  const { t } = useI18n()
  const [pro, setPro] = useState(() => loadPro())
  const [tick, setTick] = useState(0)
  const decoyReady = hasDecoy()
  void tick

  const onToggleInteract = (key: DefenseToggleKey, next: boolean) => {
    if (!loadPro()) {
      onSubscribe()
      return
    }
    saveDefenseToggle(key, next)
    setPro(loadPro())
    setTick(n => n + 1)
  }

  const onRowClick = (key: DefenseToggleKey) => {
    if (!loadPro()) onSubscribe()
    else onToggleInteract(key, !loadDefenseToggle(key))
  }

  const renderRows = (rows: ToggleRow[]) =>
    rows.map(row => {
      const locked = !pro
      const on = !locked && loadDefenseToggle(row.key)
      return (
        <li key={row.key}>
          <div
            className={`more-defense-row${locked ? ' is-pro-locked' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => onRowClick(row.key)}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onRowClick(row.key)
              }
            }}
          >
            <div className="more-defense-row-text">
              <span className="more-defense-row-title">{t(row.titleKey)}</span>
              <span className="more-defense-row-desc">{t(row.descKey)}</span>
            </div>
            <input
              className="settings-switch"
              type="checkbox"
              checked={on}
              disabled={locked}
              aria-label={t(row.titleKey)}
              onClick={e => e.stopPropagation()}
              onChange={e => onToggleInteract(row.key, e.target.checked)}
            />
          </div>
        </li>
      )
    })

  return (
    <div className={`more-defense-panel${variant === 'settings' ? ' more-defense-panel--settings' : ''}`}>
      <div className="more-defense-group">
        <div className="more-defense-group-head">
          <span className="more-defense-group-icon" aria-hidden>
            <Shield size={18} />
          </span>
          <span className="more-defense-group-title">{t('defenseSystemTitle')}</span>
        </div>
        <ul className="more-defense-list">{renderRows(DEFENSE_ROWS)}</ul>
      </div>

      <div className="more-defense-group">
        <div className="more-defense-group-head">
          <span className="more-defense-group-icon" aria-hidden>
            <PlusBadge size={18} />
          </span>
          <span className="more-defense-group-title">{t('advancedControlTitle')}</span>
        </div>
        <ul className="more-defense-list">{renderRows(ADVANCED_ROWS)}</ul>
      </div>

      <article className="more-defense-robbery-card">
        <div className="more-defense-robbery-text">
          <h3 className="more-defense-robbery-title">{t('robberyProtectionTitle')}</h3>
          <p className="more-defense-robbery-desc">{t('robberyProtectionDesc')}</p>
        </div>
        <button type="button" className="more-defense-add-btn" onClick={onRobberyAdd}>
          {decoyReady ? t('robberyProtectionConfigured') : t('add')}
        </button>
      </article>
    </div>
  )
}