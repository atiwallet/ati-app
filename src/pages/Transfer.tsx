import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { VaultPage } from '../components/VaultChrome'
import { boundChannelCount } from '../lib/vaultChannels'
import { appendVaultLog } from '../lib/vaultLog'

type Props = {
  onBack: () => void
  vault?: boolean
}

export default function Transfer({ onBack, vault = false }: Props) {
  const { t } = useI18n()
  const [address, setAddress] = useState('')
  const [amount, setAmount] = useState('')
  const [receipt, setReceipt] = useState(false)
  const channels = boundChannelCount()

  if (!vault) {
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

  if (receipt) {
    return (
      <VaultPage title={t('transferReceipt')} onBack={onBack} backLabel={t('back')}>
        <main className="sub-body vault-receipt" data-vault-receipt="1">
          <p className="vault-receipt-title">{t('transferSuccess')}</p>
          <p className="vault-receipt-amt">{amount || '0.00'} USDT</p>
          <p className="vault-receipt-addr">{address}</p>
          <p className="vault-receipt-channels" data-channel-count={channels}>
            {t('notifiedChannels', { n: channels })}
          </p>
          <button type="button" className="lock-btn" onClick={onBack}>{t('done')}</button>
        </main>
      </VaultPage>
    )
  }

  return (
    <VaultPage title={t('vaultTransfer')} onBack={onBack} backLabel={t('back')}>
      <main className="sub-body vault-settings-body">
        <p className="safe-sub">{t('vaultTransferLead')}</p>
        <input
          className="lock-input"
          value={address}
          onChange={e => setAddress(e.target.value)}
          placeholder={t('transferAddress')}
        />
        <input
          className="lock-input"
          style={{ marginTop: 12 }}
          value={amount}
          onChange={e => setAmount(e.target.value)}
          placeholder={t('transferAmount')}
          inputMode="decimal"
        />
        <button
          type="button"
          className="lock-btn"
          disabled={!address.trim() || !amount.trim()}
          onClick={() => {
            appendVaultLog('transfer')
            setReceipt(true)
          }}
        >
          {t('confirmTransfer')}
        </button>
      </main>
    </VaultPage>
  )
}
