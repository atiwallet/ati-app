import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import {
  loadChosenRoute,
  loadCurtain,
  loadFreshReceive,
  loadHideNumbers,
  loadNoAnalytics,
  loadTimeLock,
  saveChosenRoute,
  saveCurtain,
  saveFreshReceive,
  saveHideNumbers,
  saveNoAnalytics,
  saveTimeLock,
} from '../lib/armorSettings'
import { disableScreenshotProtection, enableScreenshotProtection } from '../lib/screenshot'
import { setAnalyticsDisabled } from '../lib/sentry'
import { NETWORKS, type NetworkId } from '../lib/tokens'
import { getActiveVaultKind } from '../lib/session'
import { load } from '../lib/store'
import { vaultIsWatch, type Vault } from '../lib/vault'
import { useState } from 'react'

export type ArmorSettingId =
  | 'fresh-address'
  | 'chosen-route'
  | 'hide-numbers'
  | 'curtain'
  | 'time-lock'
  | 'keys-on-device'
  | 'no-account'
  | 'no-analytics'

type Props = {
  item: ArmorSettingId
  onBack: () => void
  onHideNumbers?: (hidden: boolean) => void
}

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className="sub-back" onClick={onClick} aria-label={label}>
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

const TITLE: Record<ArmorSettingId, 'armorFreshAddress' | 'armorChosenRoute' | 'armorHideNumbers' | 'armorCurtain' | 'armorTimeLock' | 'armorKeysOnDevice' | 'armorNoAccount' | 'armorNoAnalytics'> = {
  'fresh-address': 'armorFreshAddress',
  'chosen-route': 'armorChosenRoute',
  'hide-numbers': 'armorHideNumbers',
  curtain: 'armorCurtain',
  'time-lock': 'armorTimeLock',
  'keys-on-device': 'armorKeysOnDevice',
  'no-account': 'armorNoAccount',
  'no-analytics': 'armorNoAnalytics',
}

export default function ArmorItemSettings({ item, onBack, onHideNumbers }: Props) {
  const { t } = useI18n()
  const [fresh, setFresh] = useState(() => loadFreshReceive())
  const [route, setRoute] = useState<NetworkId | ''>(() => loadChosenRoute() ?? '')
  const [hidden, setHidden] = useState(() => loadHideNumbers())
  const [curtain, setCurtain] = useState(() => loadCurtain())
  const [timeLock, setTimeLock] = useState(() => loadTimeLock())
  const [noAnalytics, setNoAnalytics] = useState(() => loadNoAnalytics())
  const vault = load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as Vault | null
  const keysOnDevice = !vaultIsWatch(vault)

  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <BackButton onClick={onBack} label={t('back')} />
        <h1 className="sub-title">{t(TITLE[item])}</h1>
      </header>
      <main className="sub-body settings-body">
        {item === 'fresh-address' ? (
          <>
            <label className="settings-row">
              <span className="settings-row-label">{t('armorFreshAddress')}</span>
              <input
                className="settings-switch"
                type="checkbox"
                checked={fresh}
                data-testid="armor-setting-fresh-address"
                onChange={e => setFresh(saveFreshReceive(e.target.checked))}
              />
            </label>
            <p className="settings-hint">{t('armorFreshAddressLead')}</p>
          </>
        ) : null}

        {item === 'chosen-route' ? (
          <>
            <p className="settings-hint">{t('armorChosenRouteLead')}</p>
            {NETWORKS.map(network => (
              <button
                key={network.id}
                type="button"
                className="settings-row"
                data-testid={`armor-route-${network.id}`}
                onClick={() => setRoute(saveChosenRoute(network.id))}
              >
                <span className="settings-row-label">{network.name}</span>
                {route === network.id ? <span className="settings-row-value">✓</span> : null}
              </button>
            ))}
          </>
        ) : null}

        {item === 'hide-numbers' ? (
          <>
            <label className="settings-row">
              <span className="settings-row-label">{t('armorHideNumbers')}</span>
              <input
                className="settings-switch"
                type="checkbox"
                checked={hidden}
                data-testid="armor-setting-hide-numbers"
                onChange={e => {
                  const next = saveHideNumbers(e.target.checked)
                  setHidden(next)
                  onHideNumbers?.(next)
                }}
              />
            </label>
            <p className="settings-hint">{t('armorHideNumbersLead')}</p>
          </>
        ) : null}

        {item === 'curtain' ? (
          <>
            <label className="settings-row">
              <span className="settings-row-label">{t('armorCurtain')}</span>
              <input
                className="settings-switch"
                type="checkbox"
                checked={curtain}
                data-testid="armor-setting-curtain"
                onChange={e => {
                  const next = saveCurtain(e.target.checked)
                  setCurtain(next)
                  if (next) enableScreenshotProtection()
                  else disableScreenshotProtection()
                }}
              />
            </label>
            <p className="settings-hint">{t('armorCurtainLead')}</p>
          </>
        ) : null}

        {item === 'time-lock' ? (
          <>
            <label className="settings-row">
              <span className="settings-row-label">{t('armorTimeLock')}</span>
              <input
                className="settings-switch"
                type="checkbox"
                checked={timeLock}
                data-testid="armor-setting-time-lock"
                onChange={e => setTimeLock(saveTimeLock(e.target.checked))}
              />
            </label>
            <p className="settings-hint">{t('armorTimeLockLead')}</p>
          </>
        ) : null}

        {item === 'keys-on-device' ? (
          <p className="settings-hint">{keysOnDevice ? t('armorKeysOnDeviceLead') : t('armorKeysWatchLead')}</p>
        ) : null}

        {item === 'no-account' ? (
          <p className="settings-hint">{t('armorNoAccountLead')}</p>
        ) : null}

        {item === 'no-analytics' ? (
          <>
            <label className="settings-row">
              <span className="settings-row-label">{t('armorNoAnalytics')}</span>
              <input
                className="settings-switch"
                type="checkbox"
                checked={noAnalytics}
                data-testid="armor-setting-no-analytics"
                onChange={e => {
                  const next = saveNoAnalytics(e.target.checked)
                  setNoAnalytics(next)
                  setAnalyticsDisabled(next)
                }}
              />
            </label>
            <p className="settings-hint">{t('armorNoAnalyticsLead')}</p>
          </>
        ) : null}
      </main>
    </div>
  )
}
