import { useEffect, useMemo, useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { findAddressBookEntry, isWhitelistedAddress } from '../lib/addressBook'
import { loadNetwork } from '../lib/chain'
import { assertFeeConfigBeforeSend, feeConfigUserMessage } from '../lib/feeConfig'
import AddressBook from './AddressBook'

type Props = { onBack: () => void }

type Step = 'form' | 'confirm-unknown' | 'review'

function activeChainId() {
  return loadNetwork() === 'testnet' ? 84532 : 8453
}

export default function Transfer({ onBack }: Props) {
  const { t } = useI18n()
  const [bookOpen, setBookOpen] = useState(false)
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [step, setStep] = useState<Step>('form')
  const [feeReady, setFeeReady] = useState(false)
  const [feeError, setFeeError] = useState<string | null>(null)
  const entry = useMemo(() => findAddressBookEntry(recipient), [recipient])
  const typed = recipient.trim().length > 0
  const whitelisted = typed && isWhitelistedAddress(recipient)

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
      next()
    } catch (error) {
      setFeeReady(false)
      setFeeError(feeConfigUserMessage(error))
    }
  }

  if (bookOpen) {
    return (
      <AddressBook
        onBack={() => setBookOpen(false)}
        onPick={picked => {
          setRecipient(picked.address)
          setBookOpen(false)
        }}
      />
    )
  }

  const continueTransfer = () => {
    if (!feeReady || feeError || !recipient.trim() || !amount.trim()) return
    void verifyFeeThen(() => {
      if (!isWhitelistedAddress(recipient)) {
        setStep('confirm-unknown')
        return
      }
      setStep('review')
    })
  }

  if (step === 'confirm-unknown') {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <button type="button" className="sub-back" onClick={() => setStep('form')} aria-label={t('back')}>
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className="sub-title">{t('secondConfirm')}</h1>
        </header>
        <main className="sub-body">
          {feeError ? <p className="sub-placeholder" role="alert">{feeError}</p> : null}
          <p className="whitelist-warn" data-testid="not-in-whitelist">未在白名单</p>
          <p className="settings-hint">{t('confirmUnknownLead')}</p>
          <div className="transfer-review">
            <div className="settings-row">
              <span className="settings-row-label">{t('recipient')}</span>
              <span className="settings-row-value transfer-addr">{recipient}</span>
            </div>
            <div className="settings-row">
              <span className="settings-row-label">{t('amount')}</span>
              <span className="settings-row-value">{amount} USDT</span>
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
      </div>
    )
  }

  if (step === 'review') {
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <button type="button" className="sub-back" onClick={() => setStep('form')} aria-label={t('back')}>
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className="sub-title">{t('transfer')}</h1>
        </header>
        <main className="sub-body">
          {feeError ? <p className="sub-placeholder" role="alert">{feeError}</p> : null}
          {entry ? (
            <p className="whitelist-ok" data-testid="whitelist-ok">
              {t('whitelisted')} · {entry.name}
            </p>
          ) : (
            <p className="whitelist-warn">未在白名单</p>
          )}
          <div className="settings-row">
            <span className="settings-row-label">{t('recipient')}</span>
            <span className="settings-row-value transfer-addr">{recipient}</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">{t('amount')}</span>
            <span className="settings-row-value">{amount} USDT</span>
          </div>
          <p className="settings-hint">{t('transferReviewLead')}</p>
          <button className="lock-btn" type="button" onClick={onBack}>{t('done')}</button>
        </main>
      </div>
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
      <main className="sub-body">
        {feeError ? (
          <p className="sub-placeholder" role="alert">{feeError}</p>
        ) : !feeReady ? null : (
          <>
            <label className="field-label">{t('recipient')}</label>
            <input
              className="lock-input"
              data-testid="transfer-recipient"
              value={recipient}
              onChange={e => setRecipient(e.target.value)}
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
            <button
              className="lock-btn"
              type="button"
              data-testid="transfer-continue"
              disabled={!recipient.trim() || !amount.trim()}
              onClick={continueTransfer}
            >
              {t('continueTransfer')}
            </button>
          </>
        )}
      </main>
    </div>
  )
}
