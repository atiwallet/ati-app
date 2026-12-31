import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { PRO_MONTHLY, PRO_YEARLY, purchaseProduct, restorePurchases } from '../lib/purchases'
import { loadPro } from '../lib/ui'

type Props = { onBack: () => void }

export default function Subscribe({ onBack }: Props) {
  const { t } = useI18n()
  const [pro, setPro] = useState(() => loadPro())
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const run = async (action: () => Promise<{ ok: boolean; reason?: string }>, restored = false) => {
    if (busy) return
    setBusy(true)
    setNote('')
    const result = await action()
    setPro(loadPro())
    setBusy(false)
    if (result.ok && loadPro()) {
      setNote(t('subscribeActive'))
      return
    }
    if (!result.ok && result.reason === 'cancelled') return
    if (result.ok && restored) {
      setNote(t('subscribeRestoreEmpty'))
      return
    }
    setNote(t(result.reason === 'unavailable' ? 'purchaseUnavailable' : 'purchaseFailed'))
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
        <h1 className="sub-title">{t('subscribe')}</h1>
      </header>
      <main className="sub-body">
        <p className="sub-placeholder">{t('subscribeCopy')}</p>
        {pro ? <p className="settings-hint" data-testid="subscribe-active">{t('subscribeActive')}</p> : null}
        <button
          type="button"
          className="lock-btn"
          data-testid="subscribe-monthly"
          disabled={busy || pro}
          onClick={() => { void run(() => purchaseProduct(PRO_MONTHLY)) }}
        >
          {t('subscribeMonthly')}
        </button>
        <button
          type="button"
          className="lock-btn"
          data-testid="subscribe-yearly"
          disabled={busy || pro}
          onClick={() => { void run(() => purchaseProduct(PRO_YEARLY)) }}
        >
          {t('subscribeYearly')}
        </button>
        <button
          type="button"
          className="lock-btn create-secondary"
          data-testid="subscribe-restore"
          disabled={busy}
          onClick={() => { void run(() => restorePurchases(), true) }}
        >
          {t('subscribeRestore')}
        </button>
        {note ? <p className="settings-hint" role="status">{note}</p> : null}
      </main>
    </div>
  )
}
