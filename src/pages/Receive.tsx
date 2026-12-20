import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { copyAddress } from '../lib/clipboard'

type Props = {
  address: string
  onBack: () => void
}

export default function Receive({ address, onBack }: Props) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)

  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('receive')}</h1>
      </header>
      <main className="sub-body">
        <p className="settings-hint">{t('receiveAddress')}</p>
        <div className="private-key-box" data-testid="receive-address">{address}</div>
        <button
          className="lock-btn"
          type="button"
          data-testid="copy-address"
          onClick={() => {
            void copyAddress(address).then(() => setCopied(true))
          }}
        >
          {copied ? t('copied') : t('copyAddress')}
        </button>
        <p className="settings-hint">{t('clipboardClearsSoon')}</p>
      </main>
    </div>
  )
}
