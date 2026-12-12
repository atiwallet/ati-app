import { useEffect, useRef, useState } from 'react'
import { ASSETS, AVAILABLE, canAdvance, exceedsFreeCap, pushKey, type CheckAsset, type ClaimMethod, type ExpiryId } from '../lib/check'
import { rememberIssuedCheck } from '../lib/issuedChecks'
import { loadPro } from '../lib/ui'
import CheckClaim from './CheckClaim'
import CheckConfirm from './CheckConfirm'
import CheckExpiry from './CheckExpiry'
import Subscribe from './Subscribe'
import HeaderLogo from '../components/HeaderLogo'

type Props = { onBack: () => void }

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const

function BackspaceIcon() {
  return (
    <svg width={22} height={22} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M8 6h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8l-5-6 5-6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M11 10l4 4M15 10l-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export default function CreateCheck({ onBack }: Props) {
  const [raw, setRaw] = useState('0')
  const [asset, setAsset] = useState<CheckAsset>('USDT')
  const [subscribed, setSubscribed] = useState(() => loadPro())
  const [showSub, setShowSub] = useState(false)
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [expiry, setExpiry] = useState<ExpiryId | null>(null)
  const [claim, setClaim] = useState<ClaimMethod>('link')
  const [note, setNote] = useState('')
  const savedIssue = useRef(false)
  const [claimToken] = useState(() => {
    const bytes = crypto.getRandomValues(new Uint8Array(8))
    return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('')
  })

  useEffect(() => {
    if (showSub || step !== 1) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (/^[0-9]$/.test(e.key) || e.key === '.') {
        e.preventDefault()
        setRaw(r => pushKey(r, e.key))
        return
      }
      if (e.key === 'Backspace') {
        e.preventDefault()
        setRaw(r => pushKey(r, 'del'))
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [showSub, step])

  if (showSub) {
    return (
      <Subscribe
        onBack={() => {
          setSubscribed(loadPro())
          setShowSub(false)
        }}
      />
    )
  }

  if (step === 4) {
    return (
      <CheckConfirm
        amount={raw}
        asset={asset}
        expiry={expiry}
        method={claim}
        onBack={() => setStep(3)}
        onDone={onBack}
        onIssued={() => {
          if (savedIssue.current || !expiry) return
          savedIssue.current = true
          rememberIssuedCheck({
            id: crypto.randomUUID(),
            amount: raw,
            asset,
            expiry,
            issuedAt: Date.now(),
          })
        }}
      />
    )
  }

  if (step === 3) {
    return (
      <CheckClaim
        subscribed={subscribed}
        method={claim}
        onMethod={setClaim}
        note={note}
        onNote={setNote}
        token={claimToken}
        onBack={() => setStep(2)}
        onNext={() => setStep(4)}
      />
    )
  }

  if (step === 2) {
    return (
      <CheckExpiry
        subscribed={subscribed}
        selected={expiry}
        onSelect={setExpiry}
        onBack={() => setStep(1)}
        onSubscribe={() => setShowSub(true)}
        onNext={() => setStep(3)}
      />
    )
  }

  const ready = canAdvance(raw, AVAILABLE[asset])
  const capped = exceedsFreeCap(raw, asset, subscribed)

  return (
    <div className="subpage check-create">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">创建量子支票</h1>
      </header>

      <div className="check-steps" role="list" aria-label="创建步骤">
        {[0, 1, 2, 3].map(i => (
          <span
            key={i}
            role="listitem"
            className={`check-dot${i === 0 ? ' is-on' : ''}`}
            aria-current={i === 0 ? 'step' : undefined}
            aria-label={`步骤 ${i + 1}`}
          />
        ))}
      </div>

      <div className="check-stage">
        <p className="check-kicker">金额</p>
        <input
          className="check-amount"
          lang="en"
          inputMode="none"
          readOnly
          value={raw}
          aria-label="金额"
        />
        {capped ? (
          <p className="check-cap">
            基础版单张上限 100U · <button type="button" className="check-pro" onClick={() => setShowSub(true)}>开通 PRO</button> 解除限制
          </p>
        ) : null}
        <div className="check-assets" role="listbox" aria-label="资产">
          {ASSETS.map(name => (
            <button
              key={name}
              type="button"
              role="option"
              aria-selected={asset === name}
              className={`check-asset${asset === name ? ' is-on' : ''}`}
              onClick={() => setAsset(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="check-pad" role="group" aria-label="数字键盘">
        {KEYS.map(key => (
          <button
            key={key}
            type="button"
            className="check-key"
            aria-label={key === 'del' ? '删除' : key}
            onClick={() => setRaw(r => pushKey(r, key))}
          >
            {key === 'del' ? <BackspaceIcon /> : key}
          </button>
        ))}
      </div>

      <div className="check-footer">
        <button
          type="button"
          className="check-next"
          disabled={!ready}
          onClick={() => { if (ready) setStep(2) }}
        >
          下一步
        </button>
      </div>
    </div>
  )
}
