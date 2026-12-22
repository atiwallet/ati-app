import { useEffect, useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import ReceiveAddress from '../components/ReceiveAddress'
import TokenNetworkPicker, { useAssetSelection } from '../components/TokenNetworkPicker'
import { useI18n } from '../components/I18nProvider'
import { activeAddress } from '../lib/chain'
import { renderReceiveQr } from '../lib/receiveQr'
import { networkChainId } from '../lib/tokens'

type Props = { onBack: () => void }

export default function Receive({ onBack }: Props) {
  const { t } = useI18n()
  const [address] = useState(() => activeAddress())
  const [qr, setQr] = useState<string | null>(null)
  const { networkId, token, network, selectNetwork, selectToken } = useAssetSelection()
  const chainId = networkChainId(networkId)

  useEffect(() => {
    let alive = true
    if (!address) return
    void renderReceiveQr(address, chainId).then(dataUrl => {
      if (alive) setQr(dataUrl)
    }).catch(() => {
      if (alive) setQr(null)
    })
    return () => { alive = false }
  }, [address, chainId])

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
      <main className="sub-body safe-receive-body receive-body">
        <TokenNetworkPicker
          networkId={networkId}
          token={token}
          onNetworkChange={selectNetwork}
          onTokenChange={selectToken}
        />
        <p className="receive-network-notice" data-testid="receive-network-notice">
          {t('onlySendOnNetwork', { token: token.symbol, network: network.name })}
        </p>
        {network.kind === 'solana' ? (
          <p className="receive-network-warn" data-testid="receive-solana-notice">
            {t('solanaEvmAddressNotice')}
          </p>
        ) : (
          <p className="receive-address-kind">{t('evmAddressLabel')}</p>
        )}
        <div className="receive-qr-card">
          <div className="safe-qr-wrap receive-qr-wrap">
            <span className="safe-corner safe-corner-tl" aria-hidden />
            <span className="safe-corner safe-corner-tr" aria-hidden />
            <span className="safe-corner safe-corner-bl" aria-hidden />
            <span className="safe-corner safe-corner-br" aria-hidden />
            {qr ? (
              <img className="safe-qr receive-qr" src={qr} alt="" width={240} height={240} />
            ) : (
              <div className="safe-qr safe-qr-empty receive-qr" />
            )}
          </div>
        </div>
        {address ? <ReceiveAddress address={address} /> : null}
        <p className="safe-scan">{t('receiveScan')}</p>
        <p className="settings-hint">{t('clipboardClearsSoon')}</p>
      </main>
    </div>
  )
}
