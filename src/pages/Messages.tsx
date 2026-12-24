import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { Mail } from '../components/Icons'

type Props = { onBack: () => void }

export default function Messages({ onBack }: Props) {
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
        <h1 className="sub-title">{t('messages')}</h1>
      </header>
      <main className="sub-body messages-body">
        <div className="messages-empty" data-testid="messages-empty">
          <span className="messages-empty-icon" aria-hidden>
            <Mail size={40} stroke="currentColor" strokeWidth={1.5} />
          </span>
          <p className="messages-empty-text">{t('messagesEmpty')}</p>
        </div>
      </main>
    </div>
  )
}