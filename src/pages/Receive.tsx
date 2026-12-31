import { useEffect, useState } from 'react'
import { loadFreshReceive } from '../lib/armorSettings'
import { reserveEvmReceiveAddress } from '../lib/evmAccounts'
import HeaderLogo from '../components/HeaderLogo'
import ReceiveAddress from '../components/ReceiveAddress'
import TokenNetworkPicker, { useAssetSelection } from '../components/TokenNetworkPicker'
import { useI18n } from '../components/I18nProvider'
import { readActiveEvmIndex } from '../lib/evmAccounts'
import { walletDisplayAddress } from '../lib/displayAddress'
import { renderReceiveQr } from '../lib/receiveQr'
import { networkChainId } from '../lib/tokens'

type Props = { onBack: () => void }

export default function Receive({ onBack }: Props) {
  const { t } = useI18n()
  const { networkId, token, network, selectNetwork, selectToken } = useAssetSelection()
  const evmAccountIndex = readActiveEvmIndex()
  const isNativeChain = network.kind === 'solana' || network.kind === 'bitcoin'
  const [freshAddress, setFreshAddress] = useState<string | null>(null)
  const address = freshAddress ?? walletDisplayAddress(networkId, network.kind)
  const [qr, setQr] = useState<string | null>(null)

  useEffect(() => {
    if (!loadFreshReceive() || network.kind !== 'evm') {
      setFreshAddress(null)
      return
    }
    setFreshAddress(reserveEvmReceiveAddress())
  }, [networkId, network.kind])
  const chainId = networkChainId(networkId)

  useEffect(() => {
    let alive = true
    const display = freshAddress ?? walletDisplayAddress(networkId, network.kind)
    if (!display) {
      setQr(null)
      return
    }
    void renderReceiveQr(display, isNativeChain ? null : chainId).then(dataUrl => {
      if (alive) setQr(dataUrl)
    }).catch(() => {
      if (alive) setQr(null)
    })
    return () => { alive = false }
  }, [networkId, network.kind, chainId, isNativeChain, evmAccountIndex, freshAddress])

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
        {isNativeChain ? (
          <p className="receive-address-kind" data-testid="receive-native-label">
            {network.kind === 'solana' ? t('solanaNetworkLabel') : t('bitcoinNetworkLabel')}
          </p>
        ) : (
          <p className="receive-address-kind">{t('evmAddressLabel')}</p>
        )}
        {isNativeChain && !address ? (
          <p className="receive-network-warn" role="alert">{t('nativeNeedsMnemonic')}</p>
        ) : null}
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