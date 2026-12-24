import { useEffect, useState } from 'react'
import LanguagePicker from './LanguagePicker'

type Props = {
  onDone: () => void
}

const SPLASH_SEEN_KEY = 'ui:splash-seen'

export default function Splash({ onDone }: Props) {
  const [skip] = useState(() => sessionStorage.getItem(SPLASH_SEEN_KEY) === '1')
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (skip) {
      onDone()
      return
    }
    const hold = window.setTimeout(() => setLeaving(true), 280)
    return () => window.clearTimeout(hold)
  }, [onDone, skip])

  useEffect(() => {
    if (!leaving) return
    sessionStorage.setItem(SPLASH_SEEN_KEY, '1')
    const fade = window.setTimeout(onDone, 180)
    return () => window.clearTimeout(fade)
  }, [leaving, onDone])

  if (skip) return null

  return (
    <div className={`splash${leaving ? ' is-leaving' : ''}`}>
      <div className="lang-picker-entry">
        <LanguagePicker compact />
      </div>
      <div className="splash-watermark" aria-hidden>
        <img src="/entry_arms.svg" alt="" draggable={false} />
      </div>
      <div className="splash-glow" aria-hidden />
      <div className="splash-dust" aria-hidden />
      <div className="splash-center">
        <div className="splash-badger" aria-hidden />
        <div className="splash-brand">ATI Wallet</div>
        <div className="splash-tag">DECENTRALIZED DIGITAL WALLET</div>
      </div>
    </div>
  )
}
