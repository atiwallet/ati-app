import type { ReactNode } from 'react'

export function VaultWatermark() {
  return (
    <div className="vault-watermark" aria-hidden>
      <img src="/vault_garuda.png" alt="" draggable={false} />
    </div>
  )
}

export function VaultLockIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      className="vault-lock-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <rect x="5" y="11" width="14" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M8 11V8.2A4 4 0 0 1 12 4.2 4 4 0 0 1 16 8.2V11"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16" r="1.15" fill="currentColor" />
    </svg>
  )
}

export function VaultBackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className="sub-back" onClick={onClick} aria-label={label}>
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

export function VaultTitle({ title }: { title: string }) {
  return (
    <h1 className="sub-title vault-title">
      <VaultLockIcon />
      <span>{title}</span>
    </h1>
  )
}

export function VaultPage({
  title,
  onBack,
  backLabel,
  trailing,
  children,
  className = '',
  watermark = false,
}: {
  title: string
  onBack: () => void
  backLabel: string
  trailing?: ReactNode
  children: ReactNode
  className?: string
  watermark?: boolean
}) {
  return (
    <div className={`subpage vault-page${className ? ` ${className}` : ''}`}>
      {watermark ? <VaultWatermark /> : null}
      <header className="sub-top vault-top">
        <VaultBackButton onClick={onBack} label={backLabel} />
        <VaultTitle title={title} />
        {trailing ? <div className="vault-top-trail">{trailing}</div> : null}
      </header>
      {children}
    </div>
  )
}
