import { useState } from 'react'
import { Explore, Home as HomeIcon } from '../components/Icons'
import { useI18n } from '../components/I18nProvider'
import { formatFiatApprox, type Fiat } from '../lib/fiat'
import { portfolioUsd, type BalanceSnapshot } from '../lib/balance'

type Props = {
  balances: BalanceSnapshot
  fiat: Fiat
  balVisible: boolean
  onHome: () => void
  onBrowse: () => void
  onAccount: () => void
  onTunnel: () => void
  onCard: () => void
  onExplore: () => void
  onSettings: () => void
  onHelp: () => void
  onLogout: () => void
  onOrb: () => void
}

export default function Profile({
  balances,
  fiat,
  balVisible,
  onHome,
  onBrowse,
  onAccount,
  onTunnel,
  onCard,
  onExplore,
  onSettings,
  onHelp,
  onLogout,
  onOrb,
}: Props) {
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const total = portfolioUsd(balances) ?? 0
  const walletValue = balVisible ? formatFiatApprox(total, fiat).replace(/^≈\s*/, '') : '••••'
  const zero = balVisible ? formatFiatApprox(0, fiat).replace(/^≈\s*/, '') : '••••'

  const rows = [
    { key: 'account', label: t('account'), onClick: onAccount },
    { key: 'tunnel', label: t('quantumTunnel'), onClick: onTunnel },
    { key: 'card', label: t('card'), onClick: onCard },
    { key: 'explore', label: t('explore'), onClick: onExplore },
    { key: 'settings', label: t('settings'), onClick: onSettings },
    { key: 'help', label: t('help'), onClick: onHelp },
  ] as const

  return (
    <div className="profile-page">
      <header className="profile-top">
        <button type="button" className="profile-menu-btn" aria-label={t('menu')} onClick={() => setMenuOpen(true)}>
          <span />
          <span />
          <span />
        </button>
      </header>

      <main className="profile-body">
        <p className="profile-kicker">{t('totalAssets')}</p>
        <p className="profile-total">{balVisible ? formatFiatApprox(total, fiat).replace(/^≈\s*/, '') : '••••'}</p>

        <button type="button" className="profile-card" onClick={onAccount}>
          <span className="profile-card-top">
            <span>{t('wallet')}</span>
          </span>
          <span className="profile-card-value">{walletValue}</span>
          <span className="profile-card-link">{t('viewDetails')} ›</span>
        </button>

        <section className="profile-card">
          <span className="profile-card-top">
            <span>{t('rewards')}</span>
          </span>
          <span className="profile-card-value">{zero}</span>
          <span className="profile-card-link">{t('viewDetails')} ›</span>
        </section>
      </main>

      <nav className="profile-bar">
        <button type="button" className="tab" onClick={onHome}>
          <HomeIcon size={22} stroke="currentColor" />
          <span>{t('home')}</span>
        </button>
        <button type="button" className="tab tab-mid" onClick={onOrb} aria-label="ATI">
          <img className="profile-orb" src="/logo_smirk_color.png" alt="" />
        </button>
        <button type="button" className="tab active" onClick={onBrowse}>
          <Explore size={22} />
          <span>{t('browse')}</span>
        </button>
      </nav>

      {menuOpen ? (
        <div className="profile-drawer-layer">
          <button type="button" className="profile-drawer-scrim" aria-label={t('back')} onClick={() => setMenuOpen(false)} />
          <aside className="profile-drawer">
            <p className="profile-drawer-brand">#ATI</p>
            <div className="profile-drawer-rule" />
            {rows.map(row => (
              <button
                key={row.key}
                type="button"
                className="profile-drawer-row"
                onClick={() => {
                  setMenuOpen(false)
                  row.onClick()
                }}
              >
                <span>{row.label}</span>
              </button>
            ))}
            <button
              type="button"
              className="profile-drawer-logout"
              onClick={() => {
                setMenuOpen(false)
                onLogout()
              }}
            >
              {t('logout')}
            </button>
          </aside>
        </div>
      ) : null}
    </div>
  )
}
