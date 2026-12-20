import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { nextAddress } from '../lib/safe'
import { copyAddress } from '../lib/clipboard'
import { useI18n } from '../components/I18nProvider'

type Props = { onBack: () => void }

const ROTATE_S = 180

export default function SafeReceive({ onBack }: Props) {
  const { t } = useI18n()
  const [qr, setQr] = useState<string | null>(null)
  const [addr, setAddr] = useState('')
  const [copied, setCopied] = useState(false)
  const [left, setLeft] = useState(ROTATE_S)

  useEffect(() => {
    let alive = true
    let remaining = ROTATE_S
    let timer: number | undefined

    const paint = async () => {
      try {
        const next = nextAddress()
        const dataUrl = await QRCode.toDataURL(next, {
          width: 200,
          margin: 1,
          color: { dark: '#1A1A1A', light: '#EDE9DE' },
        })
        if (!alive) return
        setQr(dataUrl)
        setAddr(next)
        remaining = ROTATE_S
        setLeft(ROTATE_S)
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
        <div className="safe-qr-wrap">
          <span className="safe-corner safe-corner-tl" aria-hidden />
          <span className="safe-corner safe-corner-tr" aria-hidden />
          <span className="safe-corner safe-corner-bl" aria-hidden />
          <span className="safe-corner safe-corner-br" aria-hidden />
          {qr ? (
            <img className="safe-qr" src={qr} alt="" width={200} height={200} />
          ) : (
            <div className="safe-qr safe-qr-empty" />
          )}
        </div>
        <p className="safe-scan">{t('receiveScan')}</p>
        {addr ? <p className="safe-scan" data-testid="safe-receive-address">{addr}</p> : null}
        {addr ? (
          <button
            className="lock-btn"
            type="button"
            onClick={() => {
              void copyAddress(addr).then(() => setCopied(true))
            }}
          >
            {copied ? t('copied') : t('copyAddress')}
          </button>
        ) : null}
        <p className="safe-timer">{left}s</p>
      </main>
    </div>
  )
}
