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
  const [saved, setSaved] = useState<boolean[]>([false, false, false])
  const [shareA, setShareA] = useState('')
  const [shareB, setShareB] = useState('')
  const [recovered, setRecovered] = useState('')
  const [err, setErr] = useState('')
  const allSaved = saved.every(Boolean)

  const exportShares = () => {
    if (!mnemonic) return
    setErr('')
    setRecovered('')
    setSaved([false, false, false])
    try {
      setShares(splitMnemonic(mnemonic))
    } catch {
      setErr(t('shamirFailed'))
    }
  }

  const saveShare = async (index: number, share: string) => {
    try {
      await navigator.clipboard.writeText(share)
    } catch {
      // Saving can still be marked after the user copies the share by hand.
    }
    setSaved(current => current.map((item, itemIndex) => (itemIndex === index ? true : item)))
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
        <>
          <p className="settings-hint">{t('shamirStepShow')}</p>
          <button className="lock-btn" type="button" onClick={exportShares}>
            {t('shamirExport')}
          </button>
        </>
      ) : (
        <p className="create-lead">{t('shamirUnlockToExport')}</p>
      )}
      {shares ? (
        <>
          <p className="settings-hint">{t('shamirStepSave')}</p>
          <ol className="shamir-shares">
            {shares.map((share, index) => (
              <li key={share} className="shamir-share">
                <div className="shamir-share-label">{t('shamirShareN', { n: index + 1 })}</div>
                <code className="shamir-share-value">{share}</code>
                <button
                  className="lock-btn create-secondary"
                  type="button"
                  data-testid={`shamir-save-${index + 1}`}
                  onClick={() => { void saveShare(index, share) }}
                >
                  {saved[index] ? t('shamirSaved') : t('shamirSaveShare')}
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : null}
      {mnemonic && shares && !allSaved ? <p className="settings-hint">{t('shamirSaveAll')}</p> : null}
      {!mnemonic || allSaved ? (
        <>
          <h3 className="shamir-subtitle">{t('shamirReconstruct')}</h3>
          <p className="settings-hint">{t('shamirStepVerify')}</p>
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
        </>
      ) : null}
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
