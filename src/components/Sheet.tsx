import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react'
import { useI18n } from './I18nProvider'

type SheetProps = {
  open: boolean
  onClose: () => void
  children: ReactNode
  label?: string
}

const EASE = 'cubic-bezier(.2,.8,.2,1)'
const DURATION = 220
const CLOSE_PX = 72

export function Sheet({ open, onClose, children, label }: SheetProps) {
  const { t } = useI18n()
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)
  const [dragY, setDragY] = useState(0)
  const startY = useRef(0)
  const dragging = useRef(false)

  useEffect(() => {
    if (open) {
      setMounted(true)
      setDragY(0)
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setShown(true))
      })
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const t = window.setTimeout(() => {
      setMounted(false)
      setDragY(0)
    }, DURATION)
    return () => window.clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mounted])

  if (!mounted) return null

  const onTouchStart = (e: ReactTouchEvent) => {
    startY.current = e.touches[0]?.clientY ?? 0
    dragging.current = true
  }

  const onTouchMove = (e: ReactTouchEvent) => {
    if (!dragging.current) return
    const y = e.touches[0]?.clientY ?? startY.current
    setDragY(Math.max(0, y - startY.current))
  }

  const onTouchEnd = () => {
    if (!dragging.current) return
    dragging.current = false
    if (dragY >= CLOSE_PX) {
      onClose()
      return
    }
    setDragY(0)
  }

  const panelY = shown ? `${dragY}px` : '100%'
  const transitioning = !dragging.current

  return (
    <div className={`sheet${shown ? ' is-open' : ''}`}>
      <button
        type="button"
        className="sheet-backdrop"
        aria-label={t('close')}
        onClick={onClose}
        style={{
          opacity: shown ? Math.max(0, 1 - dragY / 240) : 0,
          transition: transitioning ? `opacity ${DURATION}ms ${EASE}` : 'none',
        }}
      />
      <div
        className="sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        style={{
          transform: `translateY(${panelY})`,
          transition: transitioning ? `transform ${DURATION}ms ${EASE}` : 'none',
        }}
      >
        <div className="sheet-handle" aria-hidden />
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

type SheetOptionProps = {
  icon: ReactNode
  title: string
  desc?: string
  onClick?: () => void
}

export function SheetOption({ icon, title, desc, onClick }: SheetOptionProps) {
  return (
    <button type="button" className="sheet-option" onClick={onClick}>
      <span className="sheet-option-ico">{icon}</span>
      <span className="sheet-option-copy">
        <span className="sheet-option-title">{title}</span>
        {desc ? <span className="sheet-option-desc">{desc}</span> : null}
      </span>
    </button>
  )
}
