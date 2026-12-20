type Props = {
  tone: 'yellow' | 'red'
  text: string
  onDismiss?: () => void
  testId?: string
}

export default function SecurityBanner({ tone, text, onDismiss, testId }: Props) {
  return (
    <div
      className={`sec-banner sec-banner-${tone}`}
      role="status"
      data-testid={testId}
    >
      <span>{text}</span>
      {onDismiss ? (
        <button type="button" className="sec-banner-dismiss" onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      ) : null}
    </div>
  )
}
