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
  onMenu: () => void
}

export default function Profile({
  balances,
  fiat,
  balVisible,
  onHome,
  onBrowse,
  onAccount,
  onMenu,
}: Props) {
  const { t } = useI18n()
  const total = portfolioUsd(balances) ?? 0
  const walletValue = balVisible ? formatFiatApprox(total, fiat).replace(/^≈\s*/, '') : '••••'
  const zero = balVisible ? formatFiatApprox(0, fiat).replace(/^≈\s*/, '') : '••••'

  return (
    <div className="profile-page">
      <header className="profile-top">
        <button type="button" className="profile-menu-btn" aria-label={t('menu')} onClick={onMenu}>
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
        <button type="button" className="tab tab-mid" onClick={onMenu} aria-label={t('openMenu')}>
          <img className="wellat-mark" src="/badger-line-gold.png" alt="" />
        </button>
        <button type="button" className="tab active" onClick={onBrowse}>
          <Explore size={22} />
          <span>{t('browse')}</span>
        </button>
      </nav>
    </div>
  )
}
