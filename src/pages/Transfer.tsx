import { useEffect, useMemo, useState, type ReactNode } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import TokenNetworkPicker, { useAssetSelection } from '../components/TokenNetworkPicker'
import { useI18n } from '../components/I18nProvider'
import { VaultPage } from '../components/VaultChrome'
import { findAddressBookEntry, isWhitelistedAddress, whitelistAddresses } from '../lib/addressBook'
import { canSendDespitePoisonWarning, detectAddressPoison, POISON_WARNING } from '../lib/addressPoison'
import { activeAddress, loadNetwork } from '../lib/chain'
import { CRITICAL_CONFIG, expectedChainId, expectedFeeRouter, expectedTokenAddresses } from '../lib/criticalConfig'
import { assertFeeConfigBeforeSend, feeConfigUserMessage } from '../lib/feeConfig'
import { guardSign, PreSignError } from '../lib/preSignGuard'
import { boundChannelCount } from '../lib/vaultChannels'
import { appendVaultLog } from '../lib/vaultLog'
import AddressBook from './AddressBook'

type Props = {
  onBack: () => void
  vault?: boolean
}

type Step = 'form' | 'confirm-unknown' | 'review' | 'receipt'

const DEMO_WHITELIST = '0x1111111111111111111111111111111111111111'

function demoPoisonAddress() {
  return new URLSearchParams(window.location.search).get('poison') === '1'
}

function spoofAddress(known: string) {
  const body = known.toLowerCase().replace(/^0x/, '')
  const middle = body.slice(6, -6).replace(/[0-9a-f]/g, ch => (ch === 'f' ? '0' : 'f'))
  return `0x${body.slice(0, 6)}${middle}${body.slice(-6)}`
}

function activeChainId() {
  return expectedChainId(loadNetwork())
}

function poisonWhitelist(extra: string[] = []) {
  const known = [activeAddress(), ...extra]
  if (demoPoisonAddress()) known.push(DEMO_WHITELIST)
  return whitelistAddresses(known)
}

function TransferShell({
  vault,
  title,
  onBack,
  backLabel,
  children,
}: {
  vault: boolean
  title: string
  onBack: () => void
  backLabel: string
  children: ReactNode
}) {
  if (vault) {
    return (
      <VaultPage title={title} onBack={onBack} backLabel={backLabel}>
        {children}
      </VaultPage>
    )
  }
  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={backLabel}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{title}</h1>
      </header>
      {children}
    </div>
  )
}

export default function Transfer({ onBack, vault = false }: Props) {
  const { t } = useI18n()
  const poisonDemo = demoPoisonAddress()
  const { networkId, token, network, selectNetwork, selectToken } = useAssetSelection()
  const [bookOpen, setBookOpen] = useState(false)
  const [recipient, setRecipient] = useState(() => (poisonDemo ? spoofAddress(DEMO_WHITELIST) : ''))
  const [amount, setAmount] = useState('')
  const [step, setStep] = useState<Step>('form')
  const [feeReady, setFeeReady] = useState(false)
  const [feeError, setFeeError] = useState<string | null>(null)
  const [signError, setSignError] = useState<string | null>(null)
  const [bookTick, setBookTick] = useState(0)
  const entry = useMemo(() => findAddressBookEntry(recipient), [recipient, bookTick])
  const typed = recipient.trim().length > 0
  const whitelisted = typed && isWhitelistedAddress(recipient)
  const poisonAddresses = useMemo(() => poisonWhitelist(), [bookTick, recipient])
  const poison = detectAddressPoison(recipient, poisonAddresses)
  const sendEnabled = feeReady && canSendDespitePoisonWarning(recipient, poisonAddresses)
  const channels = boundChannelCount()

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

  const verifyFeeThen = async (next: () => void) => {
    try {
      await assertFeeConfigBeforeSend(activeChainId())
      setFeeError(null)
      setFeeReady(true)
      const network = loadNetwork()
      const tokens = expectedTokenAddresses(network)
      guardSign({
        network,
        chainId: expectedChainId(network),
        usdtAddress: tokens.usdt,
        usdcAddress: tokens.usdc,
        feeRouterAddress: expectedFeeRouter(network),
        feeAddress: CRITICAL_CONFIG.fee.feeAddress,
        verifierPublicKeyHex: CRITICAL_CONFIG.fee.verifierPublicKeyHex,
      }, () => true)
      setSignError(null)
      next()
    } catch (error) {
      if (error instanceof PreSignError) {
        setSignError(error.message)
        return
      }
      setFeeReady(false)
      setFeeError(feeConfigUserMessage(error))
    }
  }

  const finishReview = () => {
    if (vault) {
      appendVaultLog('transfer')
      setStep('receipt')
      return
    }
    onBack()
  }

  if (bookOpen) {
    return (
      <AddressBook
        onBack={() => {
          setBookOpen(false)
          setBookTick(value => value + 1)
        }}
        onPick={picked => {
          setRecipient(picked.address)
          setBookOpen(false)
          setBookTick(value => value + 1)
        }}
      />
    )
  }

  const continueTransfer = () => {
    if (!feeReady || feeError || !recipient.trim() || !amount.trim() || !sendEnabled) return
    void verifyFeeThen(() => {
      if (!isWhitelistedAddress(recipient)) {
        setStep('confirm-unknown')
        return
      }
      setStep('review')
    })
  }

  const poisonBanner = poison.poisoned ? (
    <p className="poison-warning" role="alert" data-testid="poison-warning">{POISON_WARNING}</p>
  ) : null

  if (step === 'confirm-unknown') {
    return (
      <TransferShell
        vault={vault}
        title={t('secondConfirm')}
        onBack={() => setStep('form')}
        backLabel={t('back')}
      >
        <main className="sub-body">
          {feeError ? <p className="sub-placeholder" role="alert">{feeError}</p> : null}
          {signError ? <p className="poison-warning" role="alert">{signError}</p> : null}
          <p className="whitelist-warn" data-testid="not-in-whitelist">未在白名单</p>
          {poisonBanner}
          <p className="settings-hint">{t('confirmUnknownLead')}</p>
          <div className="transfer-review">
            <div className="settings-row">
              <span className="settings-row-label">{t('recipient')}</span>
              <span className="settings-row-value transfer-addr">{recipient}</span>
            </div>
            <div className="settings-row">
              <span className="settings-row-label">{t('amount')}</span>
              <span className="settings-row-value">{amount} {token.symbol}</span>
            </div>
            <div className="settings-row">
              <span className="settings-row-label">{t('network')}</span>
              <span className="settings-row-value">{network.name}</span>
            </div>
          </div>
          <button
            className="lock-btn"
            type="button"
            data-testid="confirm-unknown"
            disabled={!feeReady || Boolean(feeError)}
            onClick={() => {
              void verifyFeeThen(() => setStep('review'))
            }}
          >
            {t('confirmAndContinue')}
          </button>
          <button className="gate-text-btn" type="button" onClick={() => setStep('form')}>{t('cancel')}</button>
        </main>
      </TransferShell>
    )
  }

  if (step === 'receipt') {
    return (
      <TransferShell
        vault={vault}
        title={t('transferReceipt')}
        onBack={onBack}
        backLabel={t('back')}
      >
        <main className="sub-body vault-receipt" data-vault-receipt="1">
          <p className="vault-receipt-title">{t('transferSuccess')}</p>
          <p className="vault-receipt-amt">{amount || '0.00'} {token.symbol}</p>
          <p className="vault-receipt-addr">{network.name}</p>
          <p className="vault-receipt-addr">{recipient}</p>
          <p className="vault-receipt-channels" data-channel-count={channels}>
            {t('notifiedChannels', { n: channels })}
          </p>
          <button type="button" className="lock-btn" onClick={onBack}>{t('done')}</button>
        </main>
      </TransferShell>
    )
  }

  if (step === 'review') {
    return (
      <TransferShell
        vault={vault}
        title={vault ? t('vaultTransfer') : t('transfer')}
        onBack={() => setStep('form')}
        backLabel={t('back')}
      >
        <main className="sub-body">
          {feeError ? <p className="sub-placeholder" role="alert">{feeError}</p> : null}
          {signError ? <p className="poison-warning" role="alert">{signError}</p> : null}
          {entry ? (
            <p className="whitelist-ok" data-testid="whitelist-ok">
              {t('whitelisted')} · {entry.name}
            </p>
          ) : (
            <p className="whitelist-warn">未在白名单</p>
          )}
          {poisonBanner}
          <div className="settings-row">
            <span className="settings-row-label">{t('recipient')}</span>
            <span className="settings-row-value transfer-addr">{recipient}</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">{t('amount')}</span>
            <span className="settings-row-value">{amount} {token.symbol}</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">{t('network')}</span>
            <span className="settings-row-value">{network.name}</span>
          </div>
          <p className="settings-hint">{t('transferReviewLead')}</p>
          <button className="lock-btn" type="button" onClick={finishReview}>{t('done')}</button>
        </main>
      </TransferShell>
    )
  }

  return (
    <TransferShell
      vault={vault}
      title={vault ? t('vaultTransfer') : t('transfer')}
      onBack={onBack}
      backLabel={t('back')}
    >
      <main className="sub-body">
        <TokenNetworkPicker
          networkId={networkId}
          token={token}
          onNetworkChange={selectNetwork}
          onTokenChange={selectToken}
        />
        {network.kind === 'solana' ? (
          <p className="receive-network-warn" data-testid="transfer-solana-notice">
            {t('solanaEvmAddressNotice')}
          </p>
        ) : (
          <p className="settings-hint">{t('sendingOnNetwork', { token: token.symbol, network: network.name })}</p>
        )}
        {feeError ? (
          <p className="sub-placeholder" role="alert">{feeError}</p>
        ) : !feeReady ? null : (
          <>
            <label className="field-label">{t('recipient')}</label>
            <input
              className="lock-input"
              data-testid="transfer-recipient"
              value={recipient}
              onChange={e => {
                setRecipient(e.target.value)
                setSignError(null)
              }}
              placeholder={t('recipientPlaceholder')}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
            {typed && !whitelisted ? (
              <p className="whitelist-warn" data-testid="not-in-whitelist">未在白名单</p>
            ) : null}
            {typed && whitelisted && entry ? (
              <p className="whitelist-ok" data-testid="whitelist-ok">
                {t('whitelisted')} · {entry.name}
              </p>
            ) : null}
            {poisonBanner}
            <button type="button" className="settings-row" onClick={() => setBookOpen(true)}>
              <span className="settings-row-label">{t('addressBook')}</span>
              <span className="settings-row-value">{t('openAddressBook')}</span>
            </button>
            <label className="field-label">{t('amount')}</label>
            <input
              className="lock-input"
              data-testid="transfer-amount"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
              inputMode="decimal"
            />
            {signError ? <p className="poison-warning" role="alert">{signError}</p> : null}
            <button
              className="lock-btn"
              type="button"
              data-testid="transfer-continue"
              disabled={!recipient.trim() || !amount.trim() || !sendEnabled}
              onClick={continueTransfer}
            >
              {t('continueTransfer')}
            </button>
          </>
        )}
      </main>
    </TransferShell>
  )
}
