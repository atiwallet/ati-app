import { useEffect, useState } from 'react'
import LanguagePicker from './LanguagePicker'

type Props = {
  onDone: () => void
}

export default function Splash({ onDone }: Props) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const hold = window.setTimeout(() => setLeaving(true), 1200)
    return () => window.clearTimeout(hold)
  }, [])

  useEffect(() => {
    if (!leaving) return
    const fade = window.setTimeout(onDone, 720)
    return () => window.clearTimeout(fade)
  }, [leaving, onDone])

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
