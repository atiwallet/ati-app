import { useEffect, useState } from 'react'
import { useI18n } from './I18nProvider'
import { copyText } from '../lib/clipboard'
import { disableScreenshotProtection, enableScreenshotProtection, SCREENSHOT_NOTICE } from '../lib/screenshot'

type Props = {
  words: string[]
  title: string
  forced: boolean
  onDone: () => void
  onBack?: () => void
}

const QUIZ_MIN = 4

function pickQuiz(length: number) {
  const count = Math.min(length, Math.max(QUIZ_MIN, 4))
  const all = Array.from({ length }, (_, index) => index)
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const picked = [...all].sort(() => Math.random() - 0.5).slice(0, count).sort((a, b) => a - b)
    const consecutive = picked.every((pos, index) => index === 0 || pos === picked[index - 1] + 1)
    if (!consecutive) return [...picked].sort(() => Math.random() - 0.5)
  }
  return [0, 3, 7, 11].slice(0, count).sort(() => Math.random() - 0.5)
}

function ShieldIcon({ on }: { on: boolean }) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      {on ? (
        <>
          <path d="M3 4.5l17 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M9.2 9.4A3.2 3.2 0 0 0 12 15.2c.7 0 1.3-.2 1.9-.6M6.2 7.1C4 8.7 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.8 0 3.4-.5 4.7-1.2M14.2 9.1A3.2 3.2 0 0 1 17 12c0 .3 0 .5-.1.8M12 5.5c5.2 0 8.3 4.3 9.1 5.6-.3.5-1 1.5-2.1 2.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.5" />
        </>
      )}
    </svg>
  )
}

export default function MnemonicBackup({
  words,
  title,
  forced,
  onDone,
  onBack,
}: Props) {
  const { t } = useI18n()
  const [shield, setShield] = useState(true)
  const [revealed, setRevealed] = useState<Record<number, boolean>>({})
  const [copied, setCopied] = useState(false)
  const [stage, setStage] = useState<'show' | 'quiz'>('show')
  const [quiz, setQuiz] = useState(() => pickQuiz(words.length))
  const [choices, setChoices] = useState(() => [...words].sort(() => Math.random() - 0.5))
  const [answers, setAnswers] = useState<string[]>([])
  const [error, setError] = useState('')
  const step = answers.length
  const position = quiz[Math.min(step, quiz.length - 1)]

  useEffect(() => {
    setQuiz(pickQuiz(words.length))
    setChoices([...words].sort(() => Math.random() - 0.5))
    setAnswers([])
    setError('')
    setStage('show')
    setRevealed({})
  }, [words])

  useEffect(() => {
    enableScreenshotProtection()
    const engage = () => {
      setShield(true)
      setRevealed({})
    }
    const onVisibility = () => {
      if (document.hidden) engage()
    }
    window.addEventListener('blur', engage)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      disableScreenshotProtection()
      window.removeEventListener('blur', engage)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1400)
    return () => window.clearTimeout(timer)
  }, [copied])

  const choose = (word: string) => {
    if (step >= quiz.length) return
    if (word !== words[quiz[step]]) {
      setError(t('quizWrong'))
      return
    }
    const next = [...answers, word]
    setAnswers(next)
    setError('')
    if (next.length === quiz.length) onDone()
  }

  const undoFrom = (index: number) => {
    if (index >= answers.length) return
    setAnswers(answers.slice(0, index))
    setError('')
  }

  const returnToShow = () => {
    setAnswers([])
    setError('')
    setStage('show')
  }

  return (
    <div className="gate-screen">
      <div className="gate-card mnemonic-card">
        <h1 className="gate-title">{title}</h1>
        {stage === 'show' ? (
          <>
            <p className="screenshot-notice" role="status">{SCREENSHOT_NOTICE}</p>
            <p className="gate-lead">{t('writeDownLead')}</p>
            <p className="gate-lead mnemonic-tap-lead">{t('tapWordToReveal')}</p>
            <ol className={`mnemonic-grid${shield ? ' is-shielded' : ''}`}>
              {words.map((word, index) => {
                const masked = shield && !revealed[index]
                return (
                  <li
                    key={`${index}-${word}`}
                    className={`mnemonic-word${masked ? ' is-masked' : ''}`}
                  >
                    <button
                      type="button"
                      className="mnemonic-word-btn"
                      onClick={() => {
                        if (!shield) return
                        setRevealed(current => ({ ...current, [index]: !current[index] }))
                      }}
                      aria-label={masked ? t('tapWordToReveal') : word}
                    >
                      <span>{index + 1}</span>
                      <span>{word}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="mnemonic-actions">
              <button
                className="mnemonic-action"
                type="button"
                onClick={() => {
                  void copyText(words.join(' ')).then(() => setCopied(true))
                }}
              >
                {copied ? t('copied') : t('copyMnemonic')}
              </button>
              <button
                className={`mnemonic-action mnemonic-shield${shield ? ' is-on' : ''}`}
                type="button"
                aria-label={t('antiScreenshot')}
                aria-pressed={shield}
                onClick={() => {
                  setShield(value => !value)
                  setRevealed({})
                }}
              >
                <ShieldIcon on={shield} />
              </button>
            </div>
            <button className="lock-btn" type="button" onClick={() => { setError(''); setStage('quiz') }}>
              {forced ? t('startVerifyForced') : t('startVerify')}
            </button>
            {!forced && onBack ? (
              <button className="gate-text-btn" type="button" onClick={onBack}>{t('back')}</button>
            ) : null}
          </>
        ) : (
          <>
            <p className="screenshot-notice" role="status">{SCREENSHOT_NOTICE}</p>
            <p className="gate-lead">{t('quizWord', { n: position + 1, step: Math.min(step + 1, quiz.length), total: quiz.length })}</p>
            <div className="mnemonic-slots" aria-label={t('quizSteps', { total: quiz.length })}>
              {quiz.map((pos, index) => {
                const filled = index < step
                const className = `mnemonic-slot${index === step ? ' is-active' : ''}${filled ? ' is-filled' : ''}`
                if (filled) {
                  return (
                    <button
                      key={pos}
                      type="button"
                      className={className}
                      onClick={() => undoFrom(index)}
                    >
                      {answers[index]}
                    </button>
                  )
                }
                return (
                  <span key={pos} className={className}>
                    {`#${pos + 1}`}
                  </span>
                )
              })}
            </div>
            <div className="mnemonic-choices">
              {choices.map((word, index) => (
                <button key={`${index}-${word}`} className="mnemonic-choice" type="button" onClick={() => choose(word)}>
                  {word}
                </button>
              ))}
            </div>
            {error ? <div className="lock-err">{error}</div> : null}
            <button className="gate-text-btn" type="button" onClick={returnToShow}>{t('back')}</button>
          </>
        )}
      </div>
    </div>
  )
}
