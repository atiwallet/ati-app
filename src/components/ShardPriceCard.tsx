import { useState } from 'react'
import { useI18n } from './I18nProvider'
import { purchaseProduct, SHAMIR_ONCE } from '../lib/purchases'
import { shardFlowUnlocked } from '../lib/ui'

type Props = {
  onUnlocked: () => void
}

export default function ShardPriceCard({ onUnlocked }: Props) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const buy = async () => {
    if (busy) return
    setBusy(true)
    setNote('')
    const result = await purchaseProduct(SHAMIR_ONCE)
    setBusy(false)
    if (result.ok && shardFlowUnlocked()) {
      onUnlocked()
      return
    }
    if (!result.ok && result.reason === 'cancelled') return
    setNote(result.ok ? '' : t(result.reason === 'unavailable' ? 'purchaseUnavailable' : 'purchaseFailed'))
  }

  return (
    <article className="shard-price-card" data-testid="shard-price-card">
      <button
        type="button"
        className="shard-price-buy"
        data-testid="shard-price-buy"
        disabled={busy}
        onClick={() => { void buy() }}
      >
        {t('shardPrice')}
      </button>
      <p className="shard-price-foot">{t('shardPriceFoot')}</p>
      {note ? <p className="settings-hint" role="status">{note}</p> : null}
    </article>
  )
}
