import { useLayoutEffect, useRef, type ReactNode } from 'react'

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

export function SecurityBannerStack({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const node = ref.current
    const update = () => {
      const height = node?.offsetHeight ?? 0
      document.documentElement.style.setProperty('--sec-banner-offset', `${height}px`)
    }
    update()
    if (!node || typeof ResizeObserver === 'undefined') {
      return () => {
        document.documentElement.style.setProperty('--sec-banner-offset', '0px')
      }
    }
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => {
      observer.disconnect()
      document.documentElement.style.setProperty('--sec-banner-offset', '0px')
    }
  }, [children])

  return (
    <div className="sec-banner-stack" ref={ref}>
      {children}
    </div>
  )
}
