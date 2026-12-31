import { useRef, useState } from 'react'
import { Caret } from '../components/Icons'
import { useI18n } from '../components/I18nProvider'
import {
  APP_VERSION,
  activeAddress,
  loadDevOn,
  loadDevOpen,
  loadNetwork,
  saveDevOn,
  saveDevOpen,
  saveNetwork,
  type Network,
} from '../lib/chain'
import { LANGS, langLabel } from '../lib/i18n'
import {
  applyTheme,
  loadDefaultHome,
  loadTheme,
  saveDefaultHome,
  saveTheme,
  saveTunnelVisible,
  type DefaultHome,
  type ThemeMode,
} from '../lib/ui'
import type { Fiat } from '../lib/fiat'
import FiatSelect from './FiatSelect'
import PullRefresh from '../components/PullRefresh'
import HeaderLogo from '../components/HeaderLogo'
import VaultBackup from './VaultBackup'
import PrivateKey from './PrivateKey'
import VaultList from './VaultList'
import AddressBook from './AddressBook'
import TokenApprovals from './TokenApprovals'
import SharedKeySettings from './SharedKeySettings'
import ArmorItemSettings, { type ArmorSettingId } from './ArmorItemSettings'
import MoreDefensePanel from '../components/MoreDefensePanel'
import { getActiveVaultKind } from '../lib/session'
import { load } from '../lib/store'
import { vaultIsWatch, type Vault } from '../lib/vault'

type Props = {
  onBack: () => void
  tunnelVisible: boolean
  onTunnelVisible: (on: boolean) => void
  onEnterSafe: () => void
  onSubscribe: () => void
  onRobberyAdd: () => void
  onOpenMessages: () => void
  onOpenArmor: () => void
  onHideNumbers?: (hidden: boolean) => void
  startArmorItem?: ArmorSettingId | null
  startPage?: 'shared-key' | null
  fiat: Fiat
  onFiatChange: (fiat: Fiat) => void
}

type Page = 'settings' | 'fiat' | 'backup-main' | 'security' | 'hide-tunnel' | 'language' | 'private-key' | 'vaults' | 'address-book' | 'approvals' | 'shared-key' | 'armor-item'

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className="sub-back" onClick={onClick} aria-label={label}>
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

export default function Settings({
  onBack,
  tunnelVisible,
  onTunnelVisible,
  onEnterSafe,
  onSubscribe,
  onRobberyAdd,
  onOpenMessages,
  onOpenArmor,
  onHideNumbers,
  startArmorItem = null,
  startPage = null,
  fiat,
  onFiatChange,
}: Props) {
  const { t, lang, setLang } = useI18n()
  const [hidden, setHidden] = useState(!tunnelVisible)
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme())
  const [defaultHome, setDefaultHome] = useState<DefaultHome>(() => loadDefaultHome())
  const [page, setPage] = useState<Page>(startArmorItem ? 'armor-item' : startPage ?? 'settings')
  const armorItem = startArmorItem
  const [crash, setCrash] = useState(false)
  const [devOpen, setDevOpen] = useState(() => loadDevOpen())
  const [devOn, setDevOn] = useState(() => loadDevOn())
  const [network, setNetwork] = useState<Network>(() => loadNetwork())
  const versionTaps = useRef(0)
  const versionTapTimer = useRef<number>(0)
  const shownAddress = activeAddress()
  const themeOpts: { value: ThemeMode; label: string }[] = [
    { value: 'dark', label: t('themeDark') },
    { value: 'light', label: t('themeLight') },
    { value: 'gray', label: t('themeGray') },
    { value: 'blush', label: t('themeBlush') },
    { value: 'system', label: t('themeSystem') },
  ]
  const currentLang = LANGS.find(item => item.id === lang) ?? LANGS[3]

  if (crash) throw new Error('test_crash')

  if (page === 'backup-main') {
    return <VaultBackup kind="main" onBack={() => setPage('security')} />
  }

  if (page === 'private-key') {
    return <PrivateKey onBack={() => setPage('security')} />
  }

  if (page === 'vaults') {
    return <VaultList onBack={() => setPage('security')} />
  }

  if (page === 'address-book') {
    return <AddressBook onBack={() => setPage('settings')} onSubscribe={onSubscribe} />
  }

  if (page === 'approvals') {
    return <TokenApprovals onBack={() => setPage('security')} />
  }

  if (page === 'fiat') {
    return (
      <FiatSelect
        onBack={() => setPage('settings')}
        onSelect={onFiatChange}
      />
    )
  }

  if (page === 'language') {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <BackButton onClick={() => setPage('settings')} label={t('back')} />
          <h1 className="sub-title">{t('language')}</h1>
        </header>
        <main className="sub-body settings-body">
          {LANGS.map(item => (
            <button
              key={item.id}
              type="button"
              className="settings-row"
              onClick={() => setLang(item.id)}
            >
              <span className="settings-row-label">{langLabel(item)}</span>
              {item.id === lang ? <span className="settings-row-value">✓</span> : null}
            </button>
          ))}
        </main>
      </div>
    )
  }

  if (page === 'hide-tunnel') {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <BackButton onClick={() => setPage('security')} label={t('back')} />
          <h1 className="sub-title">{t('hideTunnel')}</h1>
        </header>
        <main className="sub-body settings-body">
          <label className="settings-row">
            <span className="settings-row-label">{t('hideTunnelEntry')}</span>
            <input
              className="settings-switch"
              type="checkbox"
              checked={hidden}
              onChange={e => {
                const nextHidden = e.target.checked
                setHidden(nextHidden)
                saveTunnelVisible(!nextHidden)
                onTunnelVisible(!nextHidden)
              }}
            />
          </label>
          <p className="settings-hint">
            {hidden ? t('hideTunnelHiddenHint') : t('hideTunnelShownHint')}
          </p>
          <button type="button" className="settings-row" onClick={onEnterSafe}>
            <span className="settings-row-label">{t('enterTunnel')}</span>
            <Caret size={14} />
          </button>
        </main>
      </div>
    )
  }

  if (page === 'shared-key') {
    return (
      <SharedKeySettings
        onBack={() => {
          if (startPage === 'shared-key') onBack()
          else setPage('security')
        }}
      />
    )
  }

  if (page === 'armor-item' && armorItem) {
    return (
      <ArmorItemSettings
        item={armorItem}
        onBack={() => {
          if (startArmorItem) onBack()
          else setPage('security')
        }}
        onHideNumbers={onHideNumbers}
      />
    )
  }

  if (page === 'security') {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <BackButton onClick={() => setPage('settings')} label={t('back')} />
          <h1 className="sub-title">{t('security')}</h1>
        </header>
        <main className="sub-body settings-body">
          <button type="button" className="settings-row" onClick={() => setPage('vaults')}>
            <span className="settings-row-label">{t('vaultList')}</span>
            <Caret size={14} />
          </button>
          {vaultIsWatch(load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as Vault | null) ? (
            <p className="settings-hint">{t('watchCannotSend')}</p>
          ) : (
            <>
              <button type="button" className="settings-row" onClick={() => setPage('backup-main')}>
                <span className="settings-row-label">{t('backupMnemonic')}</span>
                <Caret size={14} />
              </button>
              <button type="button" className="settings-row" onClick={() => setPage('private-key')}>
                <span className="settings-row-label">{t('exportPrivateKey')}</span>
                <Caret size={14} />
              </button>
            </>
          )}
          <button type="button" className="settings-row" onClick={() => setPage('hide-tunnel')}>
            <span className="settings-row-label">{t('hideTunnel')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPage('approvals')}>
            <span className="settings-row-label">{t('tokenApprovals')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" data-testid="armor-entry" onClick={onOpenArmor}>
            <span className="settings-row-label">{t('armorTitle')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" data-testid="shared-key-entry" onClick={() => setPage('shared-key')}>
            <span className="settings-row-label">{t('sharedKey')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-crash" onClick={() => setCrash(true)}>
            {t('crashTest')}
          </button>
        </main>
      </div>
    )
  }

  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <BackButton onClick={onBack} label={t('back')} />
        <h1 className="sub-title">{t('settings')}</h1>
      </header>
      <PullRefresh
        top={56}
        onRefresh={() => {
          setHidden(!tunnelVisible)
          const nextTheme = loadTheme()
          setTheme(nextTheme)
          applyTheme(nextTheme)
        }}
      />
      <main className="sub-body settings-body">
        <button type="button" className="settings-row" onClick={onOpenMessages}>
          <span className="settings-row-label">{t('messages')}</span>
          <Caret size={14} />
        </button>
        <MoreDefensePanel variant="settings" onSubscribe={onSubscribe} onRobberyAdd={onRobberyAdd} />

        <div className="settings-group">
          <div className="settings-group-title">{t('general')}</div>
          <label className="settings-row">
            <span className="settings-row-label">{t('defaultHome')}</span>
            <select
              className="settings-select"
              data-testid="default-home"
              value={defaultHome}
              onChange={e => {
                const next = e.target.value === 'vault' ? 'vault' : 'main'
                setDefaultHome(saveDefaultHome(next))
              }}
            >
              <option value="main">{t('defaultHomeMain')}</option>
              <option value="vault">{t('defaultHomeVault')}</option>
            </select>
          </label>
        </div>

        <div className="settings-group">
          <div className="settings-group-title">{t('currency')}</div>
          <button type="button" className="settings-row" onClick={() => setPage('fiat')}>
            <span className="settings-row-label">{t('quoteFiat')}</span>
            <span className="settings-row-value">
              {fiat.symbol} {fiat.code}
              <Caret size={14} />
            </span>
          </button>
        </div>

        <div className="settings-group">
          <div className="settings-group-title">{t('appearance')}</div>
          <label className="settings-row">
            <span className="settings-row-label">{t('themeColor')}</span>
            <select
              className="settings-select"
              value={theme}
              onChange={e => {
                const v = e.target.value as ThemeMode
                setTheme(v)
                saveTheme(v)
                applyTheme(v)
              }}
            >
              {themeOpts.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          <button type="button" className="settings-row" onClick={() => setPage('language')}>
            <span className="settings-row-label">{t('language')}</span>
            <span className="settings-row-value">
              {langLabel(currentLang)}
              <Caret size={14} />
            </span>
          </button>
        </div>

        <div className="settings-group">
          <div className="settings-group-title">{t('security')}</div>
          <button type="button" className="settings-row" data-testid="armor-settings-entry" onClick={onOpenArmor}>
            <span className="settings-row-label">{t('armorTitle')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPage('security')}>
            <span className="settings-row-label">{t('security')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPage('address-book')}>
            <span className="settings-row-label">{t('addressBook')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPage('approvals')}>
            <span className="settings-row-label">{t('tokenApprovals')}</span>
            <Caret size={14} />
          </button>
        </div>

        {devOpen ? (
          <div className="settings-group">
            <div className="settings-group-title">{t('developer')}</div>
            <label className="settings-row">
              <span className="settings-row-label">{t('developerSwitch')}</span>
              <input
                className="settings-switch"
                type="checkbox"
                checked={devOn}
                onChange={e => {
                  const v = e.target.checked
                  setDevOn(v)
                  saveDevOn(v)
                }}
              />
            </label>
            <label className="settings-row">
              <span className="settings-row-label">{t('network')}</span>
              <select
                className="settings-select"
                value={network}
                onChange={e => {
                  const next = e.target.value as Network
                  setNetwork(next)
                  saveNetwork(next)
                }}
              >
                <option value="mainnet">{t('mainnet')}</option>
                <option value="testnet">{t('testnet')}</option>
              </select>
            </label>
            {shownAddress ? (
              <div className="settings-row">
                <span className="settings-row-label">{t('address')}</span>
                <span className="settings-row-value" style={{ maxWidth: '62%', overflowWrap: 'anywhere', textAlign: 'right' }}>
                  {activeAddress()}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        <button
          type="button"
          className="settings-row"
          onClick={() => {
            versionTaps.current += 1
            window.clearTimeout(versionTapTimer.current)
            versionTapTimer.current = window.setTimeout(() => {
              versionTaps.current = 0
            }, 2000)
            if (versionTaps.current < 7) return
            versionTaps.current = 0
            setDevOpen(true)
            saveDevOpen(true)
          }}
        >
          <span className="settings-row-label">{t('version')}</span>
          <span className="settings-row-value">{APP_VERSION}</span>
        </button>
      </main>
    </div>
  )
}
