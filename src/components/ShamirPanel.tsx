import { useState } from 'react'
import { useI18n } from './I18nProvider'
import { combineMnemonic, ShamirError, splitMnemonic } from '../lib/shamir'

type Props = {
  mnemonic?: string | null
}

function errorMessage(
  error: unknown,
  t: (key: 'shamirNeedTwo' | 'shamirDuplicate' | 'shamirCorrupt' | 'shamirFailed') => string,
) {
  if (error instanceof ShamirError) {
    if (error.code === 'threshold') return t('shamirNeedTwo')
    if (error.code === 'duplicate') return t('shamirDuplicate')
    if (error.code === 'checksum' || error.code === 'format') return t('shamirCorrupt')
    return t('shamirFailed')
  }
  return t('shamirFailed')
}

export default function ShamirPanel({ mnemonic }: Props) {
  const { t } = useI18n()
  const [shares, setShares] = useState<string[] | null>(null)
  const [shareA, setShareA] = useState('')
  const [shareB, setShareB] = useState('')
  const [recovered, setRecovered] = useState('')
  const [err, setErr] = useState('')

  const exportShares = () => {
    if (!mnemonic) return
    setErr('')
    setRecovered('')
    try {
      setShares(splitMnemonic(mnemonic))
    } catch {
      setErr(t('shamirFailed'))
    }
  }

  const reconstruct = () => {
    setErr('')
    setRecovered('')
    try {
      const phrase = combineMnemonic([shareA, shareB])
      setRecovered(phrase)
    } catch (error) {
      setErr(errorMessage(error, t))
    }
  }

  return (
    <section className="shamir-panel">
      <h2 className="create-heading">{t('shamirTitle')}</h2>
      <p className="create-lead">{t('shamirLead')}</p>
      {mnemonic ? (
        <button className="lock-btn" type="button" onClick={exportShares}>
          {t('shamirExport')}
        </button>
      ) : (
        <p className="create-lead">{t('shamirUnlockToExport')}</p>
      )}
      {shares ? (
        <ol className="shamir-shares">
          {shares.map((share, index) => (
            <li key={share} className="shamir-share">
              <div className="shamir-share-label">{t('shamirShareN', { n: index + 1 })}</div>
              <code className="shamir-share-value">{share}</code>
            </li>
          ))}
        </ol>
      ) : null}
      <h3 className="shamir-subtitle">{t('shamirReconstruct')}</h3>
      <textarea
        className="lock-input import-secret shamir-input"
        value={shareA}
        onChange={e => { setShareA(e.target.value); setErr(''); setRecovered('') }}
        placeholder={t('shamirShareA')}
        autoComplete="off"
        spellCheck={false}
      />
      <textarea
        className="lock-input import-secret shamir-input"
        value={shareB}
        onChange={e => { setShareB(e.target.value); setErr(''); setRecovered('') }}
        placeholder={t('shamirShareB')}
        autoComplete="off"
        spellCheck={false}
      />
      <button
        className="lock-btn"
        type="button"
        disabled={!shareA.trim() || !shareB.trim()}
        onClick={reconstruct}
      >
        {t('shamirReconstruct')}
      </button>
      {err ? <div className="lock-err">{err}</div> : null}
      {recovered ? (
        <div className="shamir-success">
          <p>{t('shamirSuccess')}</p>
          <code className="shamir-recovered">{recovered}</code>
        </div>
      ) : null}
    </section>
  )
}
