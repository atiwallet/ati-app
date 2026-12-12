import { useEffect, useRef, useState } from 'react'

const KEY = 'ui:logo'
const MODES = ['line', 'color', 'ring'] as const
type Mode = (typeof MODES)[number]

const SRC: Record<Mode, string> = {
  line: '/logo_smirk_line.png',
  color: '/logo_smirk_color.png',
  ring: '/logo_smirk_ring.png',
}

function readMode(): Mode {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'line' || v === 'color' || v === 'ring') return v
  } catch {
    /* private mode */
  }
  return 'line'
}

export default function HeaderLogo({ className = '' }: { className?: string }) {
  const [mode, setMode] = useState<Mode>(readMode)
  const lastTap = useRef(0)

  useEffect(() => {
    const sync = () => setMode(readMode())
    window.addEventListener('ati-logo', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('ati-logo', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const onPointerUp = (e: React.PointerEvent<HTMLImageElement>) => {
    const now = performance.now()
    const gap = now - lastTap.current
    lastTap.current = now
    if (gap > 340 || gap < 30) return
    lastTap.current = 0
    e.preventDefault()
    const next = MODES[(MODES.indexOf(readMode()) + 1) % MODES.length]
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* ignore */
    }
    setMode(next)
    window.dispatchEvent(new Event('ati-logo'))
  }

  return (
    <img
      className={`header-logo is-${mode}${className ? ` ${className}` : ''}`}
      src={SRC[mode]}
      alt=""
      draggable={false}
      data-logo={mode}
      onPointerDown={e => {
        e.stopPropagation()
        if (e.cancelable) e.preventDefault()
        window.getSelection()?.removeAllRanges()
      }}
      onPointerUp={onPointerUp}
    />
  )
}
