import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { formatEther, getAddress, isAddress } from 'viem'
import AddressVerificationPhrase from '../components/AddressVerificationPhrase'
import HeaderLogo from '../components/HeaderLogo'
import TokenNetworkPicker, { useAssetSelection } from '../components/TokenNetworkPicker'
import { useI18n } from '../components/I18nProvider'
import { VaultPage } from '../components/VaultChrome'
import { findAddressBookEntry, isWhitelistedAddress, whitelistAddresses } from '../lib/addressBook'
import { addressVerificationPhrase, addressVerificationWords } from '../lib/addressVerifyPhrase'
import { canSendDespitePoisonWarning, detectAddressPoison, POISON_WARNING } from '../lib/addressPoison'
import { activeAddress, loadNetwork, type Network as TrustedNetwork } from '../lib/chain'
import { walletDisplayAddress } from '../lib/displayAddress'
import { isValidBitcoinAddress, isValidSolanaAddress } from '../lib/nativeAddress'
import {
  explorerNativeTxUrl,
  sendNativeBtc,
  sendNativeSol,
} from '../lib/nativeSend'
import { hasMnemonicSession } from '../lib/walletSession'
import { getActiveVaultKind } from '../lib/session'
import { load } from '../lib/store'
import { vaultIsWatch, type Vault as StoredVault } from '../lib/vault'
import { CRITICAL_CONFIG, expectedChainId, expectedFeeRouter, expectedTokenAddresses } from '../lib/criticalConfig'
import {
  assertFeeConfigBeforeSend,
  feeConfigUserMessage,
  type FeeConfig,
} from '../lib/feeConfig'
import {
  APPROVE_FAILED_MESSAGE,
  canBroadcastOnTestnetBase,
  estimateTestnetSendGas,
  executeTestnetSend,
  explorerTxUrl,
  formatHumanAmount,
  parseHumanAmount,
  planFeeRoute,
  type FeeRoutePlan,
} from '../lib/feeRouter'
import { getAccount } from '../lib/lock'
import { guardSign, PreSignError } from '../lib/preSignGuard'
import { boundChannelCount } from '../lib/vaultChannels'
import { appendVaultLog } from '../lib/vaultLog'
import AddressBook from './AddressBook'
import SharedKeyGate from '../components/SharedKeyGate'
import { loadSharedKey, thresholdMet } from '../lib/sharedKey'
import { loadTimeLock } from '../lib/armorSettings'
import { loadPro } from '../lib/ui'
import { FREE_DAILY_USDT } from '../lib/subscription'
import {
  amountToUsdt,
  commitLocalQuota,
  localQuotaExceeded,
  localQuotaUsed,
  releaseSendQuota,
  reserveSendQuota,
} from '../lib/sendQuota'

type Props = {
  onBack: () => void
  vault?: boolean
  onSubscribe?: () => void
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

export default function Transfer({ onBack, vault = false, onSubscribe }: Props) {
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
  const [sendError, setSendError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [gasEstimate, setGasEstimate] = useState<string | null>(null)
  const [txHashes, setTxHashes] = useState<string[]>([])
  const [verifiedFee, setVerifiedFee] = useState<FeeConfig | null>(null)
  const [bookTick, setBookTick] = useState(0)
  const [lockedVerifyPhrase, setLockedVerifyPhrase] = useState<string | null>(null)
  const [sharedApproved, setSharedApproved] = useState<string[]>([])
  const [timeLockLeft, setTimeLockLeft] = useState(0)
  const [pendingUsdt, setPendingUsdt] = useState<number | null>(null)
  const [quotaTick, setQuotaTick] = useState(0)
  const [serverQuotaSpent, setServerQuotaSpent] = useState(false)
  const quotaSpent = !loadPro() && (serverQuotaSpent || localQuotaUsed() >= FREE_DAILY_USDT)
  const quotaBlocked = quotaSpent || (pendingUsdt != null && localQuotaExceeded(pendingUsdt))
  void quotaTick
  const sharedKey = vault ? null : loadSharedKey()
  const entry = useMemo(() => findAddressBookEntry(recipient), [recipient, bookTick])
  const typed = recipient.trim().length > 0
  const whitelisted = typed && isWhitelistedAddress(recipient)
  const poisonAddresses = useMemo(() => poisonWhitelist(), [bookTick, recipient])
  const isNativeChain = network.kind === 'solana' || network.kind === 'bitcoin'
  const poison = isNativeChain
    ? { poisoned: false as const }
    : detectAddressPoison(recipient, poisonAddresses)
  const watchOnly = vaultIsWatch(load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as StoredVault | null)
  const sendEnabled =
    !watchOnly
    && (isNativeChain ? hasMnemonicSession() : feeReady)
    && (isNativeChain || canSendDespitePoisonWarning(recipient, poisonAddresses))
  const chainTrusted: TrustedNetwork = loadNetwork()
  const nativeRecipientValid = useMemo(() => {
    if (network.kind === 'solana') return isValidSolanaAddress(recipient)
    if (network.kind === 'bitcoin') return isValidBitcoinAddress(recipient, chainTrusted === 'testnet')
    return false
  }, [network.kind, recipient, chainTrusted])
  const channels = boundChannelCount()

  useEffect(() => {
    if (loadPro()) {
      setPendingUsdt(null)
      return
    }
    const value = Number(amount)
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setPendingUsdt(null)
      return
    }
    let alive = true
    void amountToUsdt(token.symbol, value).then(usdt => {
      if (alive) setPendingUsdt(usdt)
    })
    return () => { alive = false }
  }, [amount, token.symbol])

  const quotaBanner = quotaBlocked ? (
    <button
      type="button"
      className="quota-banner"
      data-testid="quota-banner"
      onClick={() => onSubscribe?.()}
    >
      {t('dailyQuotaSpent')}
    </button>
  ) : null

  const guardQuota = async () => {
    if (loadPro()) return true
    const value = Number(amount)
    const usdt = pendingUsdt ?? await amountToUsdt(token.symbol, value)
    if (usdt == null) {
      setSendError(t('quotaCheckFailed'))
      setSignError(t('quotaCheckFailed'))
      return false
    }
    setPendingUsdt(usdt)
    if (localQuotaExceeded(usdt)) {
      setQuotaTick(tick => tick + 1)
      return false
    }
    const reserved = await reserveSendQuota(usdt)
    if (reserved === 'exceeded') {
      setServerQuotaSpent(true)
      setQuotaTick(tick => tick + 1)
      setSendError(null)
      return false
    }
    if (reserved !== 'ok') {
      setSendError(t('quotaCheckFailed'))
      return false
    }
    return usdt
  }

  useEffect(() => {
    if (step !== 'review' || !loadTimeLock()) {
      setTimeLockLeft(0)
      return
    }
    setTimeLockLeft(10)
    const timer = window.setInterval(() => {
      setTimeLockLeft(left => {
        if (left <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return left - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [step])

  useEffect(() => {
    if (isNativeChain) {
      setFeeReady(hasMnemonicSession())
      setFeeError(hasMnemonicSession() ? null : t('nativeNeedsMnemonic'))
      return
    }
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
  }, [isNativeChain, t])

  const parsedNet = useMemo(
    () => parseHumanAmount(amount, token.decimals),
    [amount, token.decimals],
  )
  const routePlan: FeeRoutePlan | null = useMemo(
    () => (parsedNet == null ? null : planFeeRoute(parsedNet, token.decimals)),
    [parsedNet, token.decimals],
  )
  const serviceFeeDisplay = useMemo(() => {
    if (!routePlan || routePlan.mode !== 'feeRouter') return '0'
    return formatHumanAmount(routePlan.fee, token.decimals)
  }, [routePlan, token.decimals])

  const recipientAddress = useMemo(() => {
    const trimmed = recipient.trim()
    if (!isAddress(trimmed)) return null
    try {
      return getAddress(trimmed)
    } catch {
      return null
    }
  }, [recipient])

  const phraseMismatch = useMemo(() => {
    const current = addressVerificationWords(recipient)
    if (!current) return false
    if (lockedVerifyPhrase && lockedVerifyPhrase !== current.join(' ')) return true
    if (entry) {
      const book = addressVerificationWords(entry.address)
      if (book && book.join(' ') !== current.join(' ')) return true
    }
    if (!isNativeChain && poison.poisoned && 'matchedWhitelist' in poison && poison.matchedWhitelist) {
      const known = addressVerificationWords(poison.matchedWhitelist)
      if (known && known.join(' ') !== current.join(' ')) return true
    }
    return false
  }, [recipient, entry, isNativeChain, poison, lockedVerifyPhrase])

  const canUseNativeBroadcast =
    isNativeChain && token.native && hasMnemonicSession() && nativeRecipientValid

  const canUseTestnetBroadcast =
    canBroadcastOnTestnetBase()
    && networkId === 'base'
    && network.kind === 'evm'
    && recipientAddress != null
    && routePlan != null

  useEffect(() => {
    let cancelled = false
    if (step !== 'review' || !canUseTestnetBroadcast || !routePlan || !verifiedFee || !recipientAddress) {
      return undefined
    }
    if (!getAccount()) {
      setGasEstimate(null)
      return undefined
    }
    const tokenAddress = token.native ? null : token.address as `0x${string}`
    void estimateTestnetSendGas({
      tokenAddress,
      recipient: recipientAddress,
      plan: routePlan,
      feeAddress: getAddress(verifiedFee.feeAddress),
    })
      .then(async gasUnits => {
        if (cancelled) return
        const { createPublicClient, http } = await import('viem')
        const { baseSepolia } = await import('viem/chains')
        const { baseSepoliaRpcUrl } = await import('../lib/feeRouter')
        const client = createPublicClient({
          chain: baseSepolia,
          transport: http(baseSepoliaRpcUrl()),
        })
        const gasPrice = await client.getGasPrice()
        setGasEstimate(`~${formatEther(gasUnits * gasPrice)} ETH`)
      })
      .catch(() => {
        if (!cancelled) setGasEstimate(null)
      })
    return () => {
      cancelled = true
    }
  }, [step, canUseTestnetBroadcast, routePlan, verifiedFee, recipientAddress, token])

  const verifyFeeThen = async (next: () => void) => {
    try {
      const feeConfig = await assertFeeConfigBeforeSend(activeChainId())
      setVerifiedFee(feeConfig)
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
        feeAddress: feeConfig.feeAddress,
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
    if (sharedKey && !thresholdMet(sharedKey, sharedApproved)) {
      setSendError(t('sharedKeyNeedThreshold'))
      return
    }
    const willBroadcast = canUseNativeBroadcast || (canUseTestnetBroadcast && routePlan && verifiedFee && recipientAddress)
    if (!willBroadcast) {
      if (!canUseTestnetBroadcast || !routePlan || !verifiedFee || !recipientAddress) {
        if (vault) {
          appendVaultLog('transfer')
          setStep('receipt')
          return
        }
        onBack()
      }
      return
    }
    void (async () => {
      const reservedUsdt = await guardQuota()
      if (reservedUsdt === false) return
      const settle = (ok: boolean) => {
        if (typeof reservedUsdt !== 'number') return
        if (ok) commitLocalQuota(reservedUsdt)
        else void releaseSendQuota(reservedUsdt)
      }
      if (canUseNativeBroadcast) {
        setSending(true)
        setSendError(null)
        const testnet = chainTrusted === 'testnet'
        const send =
          network.kind === 'solana'
            ? sendNativeSol(recipient.trim(), amount, testnet)
            : sendNativeBtc(recipient.trim(), amount, testnet)
        void send
          .then(hash => {
            settle(true)
            setTxHashes([hash])
            if (vault) appendVaultLog('transfer')
            setStep('receipt')
          })
          .catch(error => {
            settle(false)
            setSendError(error instanceof Error ? error.message : '发送失败')
          })
          .finally(() => setSending(false))
        return
      }
      if (!getAccount()) {
        settle(false)
        setSendError('请先解锁钱包后再发送')
        return
      }
      setSending(true)
      setSendError(null)
      const tokenAddress = token.native ? null : token.address as `0x${string}`
      void executeTestnetSend({
        tokenAddress,
        recipient: recipientAddress!,
        plan: routePlan!,
        feeAddress: getAddress(verifiedFee!.feeAddress),
      })
        .then(result => {
          settle(true)
          setTxHashes(result.hashes)
          if (vault) appendVaultLog('transfer')
          setStep('receipt')
        })
        .catch(error => {
          settle(false)
          const message = error instanceof Error ? error.message : '发送失败'
          setSendError(message === APPROVE_FAILED_MESSAGE ? APPROVE_FAILED_MESSAGE : message)
        })
        .finally(() => setSending(false))
    })()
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
        onSubscribe={onSubscribe}
      />
    )
  }

  const continueTransfer = () => {
    if (!recipient.trim() || !amount.trim() || !sendEnabled) return
    if (!loadPro()) {
      const value = Number(amount)
      void (async () => {
        const usdt = pendingUsdt ?? await amountToUsdt(token.symbol, value)
        if (usdt == null) {
          setSignError(t('quotaCheckFailed'))
          return
        }
        setPendingUsdt(usdt)
        if (localQuotaExceeded(usdt) || localQuotaUsed() >= FREE_DAILY_USDT || serverQuotaSpent) {
          setQuotaTick(tick => tick + 1)
          return
        }
        continueAfterQuota()
      })()
      return
    }
    continueAfterQuota()
  }

  const continueAfterQuota = () => {
    if (!recipient.trim() || !amount.trim() || !sendEnabled) return
    setLockedVerifyPhrase(addressVerificationPhrase(recipient))
    if (isNativeChain) {
      if (!hasMnemonicSession()) {
        setSignError(t('nativeNeedsMnemonic'))
        return
      }
      if (!token.native) {
        setSignError(t('nativeCoinOnly'))
        return
      }
      if (!nativeRecipientValid) return
      if (!isWhitelistedAddress(recipient)) {
        setStep('confirm-unknown')
        return
      }
      setStep('review')
      return
    }
    if (!feeReady || feeError) return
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
          {quotaBanner}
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
            <AddressVerificationPhrase address={recipient} mismatch={phraseMismatch} />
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
              if (isNativeChain) {
                setStep('review')
                return
              }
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
          {txHashes.length > 0 ? (
            <div className="transfer-review">
              {txHashes.map(hash => (
                <a
                  key={hash}
                  className="settings-row-value transfer-addr"
                  href={
                    network.kind === 'solana' || network.kind === 'bitcoin'
                      ? explorerNativeTxUrl(network.kind, hash, chainTrusted === 'testnet')
                      : explorerTxUrl(hash as `0x${string}`)
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {hash}
                </a>
              ))}
            </div>
          ) : null}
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
          {quotaBanner}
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
          <AddressVerificationPhrase address={recipient} mismatch={phraseMismatch} />
          <div className="settings-row">
            <span className="settings-row-label">{t('amount')}</span>
            <span className="settings-row-value">{amount} {token.symbol}</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">{t('network')}</span>
            <span className="settings-row-value">{network.name}</span>
          </div>
          {canUseTestnetBroadcast && routePlan ? (
            <>
              <div className="settings-row" data-testid="transfer-service-fee">
                <span className="settings-row-label">服务费</span>
                <span className="settings-row-value">
                  {serviceFeeDisplay} {token.symbol}
                </span>
              </div>
              <div className="settings-row" data-testid="transfer-gas-estimate">
                <span className="settings-row-label">Gas（估算）</span>
                <span className="settings-row-value">{gasEstimate ?? '—'}</span>
              </div>
            </>
          ) : null}
          {sendError ? <p className="poison-warning" role="alert">{sendError}</p> : null}
          {sharedKey ? (
            <SharedKeyGate
              policy={sharedKey}
              approved={sharedApproved}
              onApproved={setSharedApproved}
              lead={t('sharedKeyRule', { m: sharedKey.m })}
            />
          ) : null}
          {timeLockLeft > 0 ? (
            <p className="settings-hint" data-testid="transfer-time-lock">{t('armorTimeLock')} {timeLockLeft}s</p>
          ) : null}
          <p className="settings-hint">{t('transferReviewLead')}</p>
          <button
            className="lock-btn"
            type="button"
            data-testid="transfer-confirm-send"
            disabled={sending || timeLockLeft > 0 || !feeReady || Boolean(feeError) || Boolean(sharedKey && !thresholdMet(sharedKey, sharedApproved))}
            onClick={finishReview}
          >
            {sending ? '发送中…' : canUseTestnetBroadcast || canUseNativeBroadcast ? '确认并发送' : t('done')}
          </button>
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
        {quotaBanner}
        {vaultIsWatch(load(getActiveVaultKind() === 'decoy' ? 'decoy' : 'main') as StoredVault | null) ? (
          <p className="settings-hint" role="alert">{t('watchCannotSend')}</p>
        ) : null}
        <TokenNetworkPicker
          networkId={networkId}
          token={token}
          onNetworkChange={selectNetwork}
          onTokenChange={selectToken}
        />
        {isNativeChain ? (
          <>
            <p className="settings-hint">{t('sendingOnNetwork', { token: token.symbol, network: network.name })}</p>
            <p className="receive-address-kind" data-testid="native-from-address">
              {walletDisplayAddress(networkId, network.kind) || '—'}
            </p>
            {!hasMnemonicSession() ? (
              <p className="receive-network-warn" role="alert">{t('nativeNeedsMnemonic')}</p>
            ) : null}
            {hasMnemonicSession() && !token.native ? (
              <p className="receive-network-warn" role="alert">{t('nativeCoinOnly')}</p>
            ) : null}
          </>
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
            <p className="settings-hint transfer-verify-instruction" data-testid="address-verify-instruction">
              {t('addressVerifyHint')}
            </p>
            {typed && !whitelisted ? (
              <p className="whitelist-warn" data-testid="not-in-whitelist">未在白名单</p>
            ) : null}
            {typed && whitelisted && entry ? (
              <p className="whitelist-ok" data-testid="whitelist-ok">
                {t('whitelisted')} · {entry.name}
              </p>
            ) : null}
            {poisonBanner}
            {recipient.trim() ? (
              <AddressVerificationPhrase
                address={recipient}
                mismatch={phraseMismatch}
                showHint={false}
                className="address-verify-block--form"
              />
            ) : null}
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
              disabled={!recipient.trim() || !amount.trim() || !sendEnabled || quotaBlocked}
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
