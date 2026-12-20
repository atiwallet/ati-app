import { useEffect, useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { loadNetwork } from '../lib/chain'
import { assertFeeConfigBeforeSend, feeConfigUserMessage } from '../lib/feeConfig'

type Props = { onBack: () => void }

function activeChainId() {
  return loadNetwork() === 'testnet' ? 84532 : 8453
}

export default function Transfer({ onBack }: Props) {
  const { t } = useI18n()
  const [feeReady, setFeeReady] = useState(false)
  const [feeError, setFeeError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void assertFeeConfigBeforeSend(activeChainId()).then(
      () => {
        if (cancelled) return
        setFeeError(null)
        setFeeReady(true)
      },
      error => {
        if (cancelled) return
        setFeeReady(false)
        setFeeError(feeConfigUserMessage(error))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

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
        {feeError ? (
          <p className="sub-placeholder" role="alert">{feeError}</p>
        ) : feeReady ? (
          <p className="sub-placeholder">{t('transferSoon')}</p>
        ) : null}
      </main>
    </div>
  )
}
