import { useEffect, useRef, useState } from 'react'
import { copyAddress as copyWalletAddress } from '../lib/clipboard'
import { shortReceiveAddress } from '../lib/receiveQr'
import AddressVerificationPhrase from './AddressVerificationPhrase'
import { useI18n } from './I18nProvider'

const LONG_PRESS_MS = 450

export default function ReceiveAddress({ address }: { address: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)
  const copiedTimer = useRef<number | null>(null)

  const clearPress = () => {
    if (timer.current != null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }

  useEffect(() => () => {
    clearPress()
    if (copiedTimer.current != null) window.clearTimeout(copiedTimer.current)
  }, [])

  const copyAddress = () => {
    void copyWalletAddress(address).then(() => {
      setCopied(true)
      if (copiedTimer.current != null) window.clearTimeout(copiedTimer.current)
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1400)
    })
  }

  const startPress = () => {
    clearPress()
    timer.current = window.setTimeout(() => {
      timer.current = null
      copyAddress()
    }, LONG_PRESS_MS)
  }

  return (
    <div className="receive-address-block">
      <button
        type="button"
        className="receive-address"
        data-receive-address={address}
        onPointerDown={startPress}
        onPointerUp={clearPress}
        onPointerCancel={clearPress}
        onPointerLeave={clearPress}
        onContextMenu={event => event.preventDefault()}
      >
        <span className="receive-address-short">{shortReceiveAddress(address)}</span>
      </button>
      <button type="button" className="receive-copy" onClick={copyAddress}>
        {copied ? t('copied') : t('copy')}
      </button>
      <AddressVerificationPhrase address={address} />
    </div>
  )
}
