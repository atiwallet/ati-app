import { useEffect, useState } from 'react'
import ReceiveAddress from '../components/ReceiveAddress'
import { useI18n } from '../components/I18nProvider'
import { renderReceiveQr } from '../lib/receiveQr'
import { nextAddress } from '../lib/safe'

type Props = { onBack: () => void }

const ROTATE_S = 180

export default function SafeReceive({ onBack }: Props) {
  const { t } = useI18n()
  const [qr, setQr] = useState<string | null>(null)
  const [address, setAddress] = useState('')
  const [left, setLeft] = useState(ROTATE_S)
  const [updated, setUpdated] = useState(false)

  useEffect(() => {
    let alive = true
    let remaining = ROTATE_S
    let timer: number | undefined

    let painted = false
    let hintTimer: number | undefined
    const paint = async () => {
      try {
        const addr = nextAddress()
        const dataUrl = await renderReceiveQr(addr)
        if (!alive) return
        setAddress(addr)
        setQr(dataUrl)
        remaining = ROTATE_S
        setLeft(ROTATE_S)
        if (painted) {
          setUpdated(true)
          if (hintTimer != null) window.clearTimeout(hintTimer)
          hintTimer = window.setTimeout(() => {
            if (alive) setUpdated(false)
          }, 1800)
        }
        painted = true
      } catch {
        if (alive) setQr(null)
      }
    }

    void paint()
    timer = window.setInterval(() => {
      remaining -= 1
      if (remaining <= 0) {
        void paint()
        return
      }
      setLeft(remaining)
    }, 1000)

    return () => {
      alive = false
      if (timer != null) window.clearInterval(timer)
      if (hintTimer != null) window.clearTimeout(hintTimer)
      setQr(null)
    }
  }, [])

  return (
    <div className="subpage">
      <header className="sub-top">
        <img className="header-logo" src="/vault_garuda.png" alt="" draggable={false} />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('receive')}</h1>
      </header>
      <main className="sub-body safe-receive-body">
        <div className="receive-qr-card">
          <div className="safe-qr-wrap receive-qr-wrap">
            <span className="safe-corner safe-corner-tl" aria-hidden />
            <span className="safe-corner safe-corner-tr" aria-hidden />
            <span className="safe-corner safe-corner-bl" aria-hidden />
            <span className="safe-corner safe-corner-br" aria-hidden />
            {qr ? (
              <img className="safe-qr receive-qr" src={qr} alt="" width={240} height={240} />
            ) : (
              <div className="safe-qr safe-qr-empty receive-qr" />
            )}
          </div>
        </div>
        {address ? <ReceiveAddress address={address} /> : null}
        {updated ? <p className="receive-updated">{t('updated')}</p> : null}
        <p className="safe-scan">{t('receiveScan')}</p>
        <p className="settings-hint">{t('clipboardClearsSoon')}</p>
        <p className="safe-timer">{left}s</p>
      </main>
    </div>
  )
}
