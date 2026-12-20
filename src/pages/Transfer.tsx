import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
type Props = { onBack: () => void }

export default function Transfer({ onBack }: Props) {
  const { t } = useI18n()
  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('transfer')}</h1>
      </header>
      <main className="sub-body">
        <p className="sub-placeholder">{t('transferSoon')}</p>
      </main>
    </div>
  )
}
