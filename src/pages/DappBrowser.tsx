import { useMemo, useState } from 'react'
import {
  DOMAIN_BAR_LOCK,
  domainTrust,
  fullDomainOf,
  needsFirstInteractionConfirm,
  parseBrowserUrl,
} from '../lib/dappBrowser'

type Props = { onBack: () => void }

const DEFAULT_URL = 'https://atiwallet.app'

function initialUrl() {
  const params = new URLSearchParams(window.location.search)
  if (params.get('dappUnknown') === '1') return 'https://example.com'
  if (params.get('dappKnown') === '1') return DEFAULT_URL
  return DEFAULT_URL
}

export default function DappBrowser({ onBack }: Props) {
  const [draft, setDraft] = useState(initialUrl)
  const [current, setCurrent] = useState(initialUrl)
  const [confirmed, setConfirmed] = useState<string[]>([])
  const [pendingInteraction, setPendingInteraction] = useState(false)

  const parsed = parseBrowserUrl(current)
  const domain = fullDomainOf(current)
  const trust = domainTrust(current)
  const gated = needsFirstInteractionConfirm(current, confirmed)

  const pageSrc = useMemo(() => parsed?.toString() ?? 'about:blank', [parsed])

  const navigate = (value: string) => {
    const next = parseBrowserUrl(value)
    if (!next) return
    setCurrent(next.toString())
    setDraft(next.toString())
    setPendingInteraction(false)
  }

  const requestInteraction = () => {
    if (!gated) return
    setPendingInteraction(true)
  }

  const confirmDomain = () => {
    setConfirmed(list => [...list, domain.toLowerCase()])
    setPendingInteraction(false)
  }

  return (
    <div className="dapp-shell" data-testid="dapp-shell">
      <div
        className="dapp-domain-bar"
        data-testid="dapp-domain-bar"
        data-hideable={String(DOMAIN_BAR_LOCK.hideable)}
        data-collapsible={String(DOMAIN_BAR_LOCK.collapsible)}
      >
        <button type="button" className="dapp-back" onClick={onBack} aria-label="Back">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="dapp-domain-copy">
          <span
            className={`dapp-domain-text${trust === 'verified' ? ' is-verified' : ' is-unverified'}`}
            data-testid="dapp-domain-text"
          >
            {domain}
          </span>
          {trust === 'verified' ? (
            <span className="dapp-verified-badge" data-testid="dapp-verified-badge">Verified</span>
          ) : (
            <span className="dapp-unverified-label" data-testid="dapp-unverified-label">Unverified</span>
          )}
        </div>
      </div>

      <form
        className="dapp-nav"
        onSubmit={event => {
          event.preventDefault()
          navigate(draft)
        }}
      >
        <input
          className="dapp-url-input"
          value={draft}
          onChange={event => setDraft(event.target.value)}
          aria-label="DApp URL"
          data-testid="dapp-url-input"
        />
        <button type="submit" className="dapp-go">Go</button>
      </form>

      <div className="dapp-frame-wrap">
        <iframe
          className="dapp-frame"
          title={domain}
          src={pageSrc}
          sandbox="allow-scripts allow-forms allow-same-origin"
          data-testid="dapp-frame"
        />
        {gated ? (
          <button
            type="button"
            className="dapp-interact-gate"
            onClick={requestInteraction}
            data-testid="dapp-interact-gate"
          >
            Tap to interact with {domain}
          </button>
        ) : null}
      </div>

      {pendingInteraction && gated ? (
        <div className="dapp-confirm" role="dialog" aria-modal="true" data-testid="dapp-confirm-modal">
          <div className="dapp-confirm-card">
            <h2>Unverified domain</h2>
            <p>
              {domain} is not on the ATI whitelist. Confirm you trust this site before interacting.
            </p>
            <div className="dapp-confirm-actions">
              <button type="button" className="transfer-secondary" onClick={() => setPendingInteraction(false)}>
                Cancel
              </button>
              <button type="button" className="transfer-send" onClick={confirmDomain} data-testid="dapp-confirm-continue">
                Continue
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
