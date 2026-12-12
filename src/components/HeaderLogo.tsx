import { useEffect, useRef, useState } from 'react'

const MODES = ['line', 'color', 'ring'] as const
type Mode = (typeof MODES)[number]

const SRC: Record<Mode, string> = {
  line: '/logo_smirk_line.png',
  color: '/logo_smirk_color.png',
  ring: '/logo_smirk_ring.png',
}

let sessionMode: Mode = 'line'

try {
  localStorage.removeItem('ui:logo')
} catch {
  /* private mode */
}

export default function HeaderLogo({ className = '' }: { className?: string }) {
  const [mode, setMode] = useState<Mode>(sessionMode)
  const lastTap = useRef(0)

  useEffect(() => {
    const sync = () => setMode(sessionMode)
    window.addEventListener('ati-logo', sync)
    return () => window.removeEventListener('ati-logo', sync)
  }, [])

  const onPointerUp = (e: React.PointerEvent<HTMLImageElement>) => {
    const now = performance.now()
    const gap = now - lastTap.current
    lastTap.current = now
    if (gap > 340 || gap < 30) return
    lastTap.current = 0
    e.preventDefault()
    const next = MODES[(MODES.indexOf(sessionMode) + 1) % MODES.length]
    sessionMode = next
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
