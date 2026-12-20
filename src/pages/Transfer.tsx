import { useEffect, useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { addAddressBookEntry, whitelistAddresses } from '../lib/addressBook'
import { canSendDespitePoisonWarning, detectAddressPoison, POISON_WARNING } from '../lib/addressPoison'
import { activeAddress, loadNetwork } from '../lib/chain'
import { CRITICAL_CONFIG, expectedChainId, expectedFeeRouter, expectedTokenAddresses } from '../lib/criticalConfig'
import { assertFeeConfigBeforeSend, feeConfigUserMessage } from '../lib/feeConfig'
import { guardSign, PreSignError } from '../lib/preSignGuard'

type Props = { onBack: () => void }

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

export default function Transfer({ onBack }: Props) {
  const { t } = useI18n()
  const poisonDemo = demoPoisonAddress()
  const ownAddress = activeAddress()
  const [whitelist, setWhitelist] = useState(() => {
    const extra = [ownAddress]
    if (poisonDemo) extra.push(DEMO_WHITELIST)
    return whitelistAddresses(extra)
  })

  const [recipient, setRecipient] = useState(() => (poisonDemo ? spoofAddress(DEMO_WHITELIST) : ''))
  const [amount, setAmount] = useState('')
  const [signError, setSignError] = useState<string | null>(null)
  const [signOk, setSignOk] = useState(false)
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

  const poison = detectAddressPoison(recipient, whitelist)
  const sendEnabled = feeReady && canSendDespitePoisonWarning(recipient, whitelist)

  const saveRecipient = () => {
    if (!/^0x[0-9a-fA-F]{40}$/.test(recipient.trim())) return
    addAddressBookEntry(recipient)
    const extra = [ownAddress]
    if (poisonDemo) extra.push(DEMO_WHITELIST)
    setWhitelist(whitelistAddresses(extra))
  }

  const onSend = () => {
    if (!feeReady) return
    setSignError(null)
    setSignOk(false)
    const network = loadNetwork()
    const tokens = expectedTokenAddresses(network)
    void assertFeeConfigBeforeSend(expectedChainId(network)).then(
      () => {
        try {
          guardSign({
            network,
            chainId: expectedChainId(network),
            usdtAddress: tokens.usdt,
            usdcAddress: tokens.usdc,
            feeRouterAddress: expectedFeeRouter(network),
            feeAddress: CRITICAL_CONFIG.fee.feeAddress,
            verifierPublicKeyHex: CRITICAL_CONFIG.fee.verifierPublicKeyHex,
          }, () => true)
          setSignOk(true)
        } catch (error) {
          setSignError(error instanceof PreSignError ? error.message : 'Signing was rejected.')
        }
      },
      error => {
        setFeeReady(false)
        setFeeError(feeConfigUserMessage(error))
      },
    )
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
        <h1 className="sub-title">{t('transfer')}</h1>
      </header>
      <main className="sub-body transfer-body">
        {feeError ? (
          <p className="sub-placeholder" role="alert">{feeError}</p>
        ) : feeReady ? (
          <>
            <label className="transfer-label" htmlFor="transfer-recipient">Recipient</label>
            <input
              id="transfer-recipient"
              className="transfer-input"
              value={recipient}
              onChange={event => {
                setRecipient(event.target.value)
                setSignOk(false)
                setSignError(null)
              }}
              placeholder="0x…"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              data-testid="transfer-recipient"
            />
            {poison.poisoned ? (
              <p className="poison-warning" role="alert" data-testid="poison-warning">{POISON_WARNING}</p>
            ) : null}
            <button type="button" className="transfer-secondary" onClick={saveRecipient}>
              Save to address book
            </button>

            <label className="transfer-label" htmlFor="transfer-amount">Amount</label>
            <input
              id="transfer-amount"
              className="transfer-input"
              value={amount}
              onChange={event => setAmount(event.target.value)}
              placeholder="0.00"
              inputMode="decimal"
            />

            {signError ? <p className="poison-warning" role="alert">{signError}</p> : null}
            {signOk ? <p className="transfer-ok">Pre-sign checks passed. Sending remains available.</p> : null}

            <button
              type="button"
              className="transfer-send"
              onClick={onSend}
              disabled={!sendEnabled}
              data-testid="transfer-send"
            >
              {t('send')}
            </button>
          </>
        ) : null}
      </main>
    </div>
  )
}
