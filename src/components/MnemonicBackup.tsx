import { useEffect, useState } from 'react'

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

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      /* fallback below */
    }
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  area.remove()
}

export default function MnemonicBackup({ words, title, forced, onDone, onBack }: Props) {
  const [shield, setShield] = useState(true)
  const [peek, setPeek] = useState(false)
  const [copied, setCopied] = useState(false)
  const [stage, setStage] = useState<'show' | 'quiz'>('show')
  const [quiz] = useState(() => pickQuiz(words.length))
  const [choices] = useState(() => [...words].sort(() => Math.random() - 0.5))
  const [answers, setAnswers] = useState<string[]>([])
  const [error, setError] = useState('')
  const step = answers.length
  const position = quiz[Math.min(step, quiz.length - 1)]
  const masked = shield && !peek

  useEffect(() => {
    const engage = () => {
      setShield(true)
      setPeek(false)
    }
    const onVisibility = () => {
      if (document.hidden) engage()
    }
    window.addEventListener('blur', engage)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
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
    const next = [...answers, word]
    if (next.length < quiz.length) {
      setAnswers(next)
      setError('')
      return
    }
    if (next.length < QUIZ_MIN) return
    const ok = quiz.every((pos, index) => words[pos] === next[index])
    if (!ok) {
      setAnswers([])
      setError('有单词不正确，请重新核对')
      return
    }
    onDone()
  }

  return (
    <div className="gate-screen">
      <div className="gate-card mnemonic-card">
        <h1 className="gate-title">{title}</h1>
        {stage === 'show' ? (
          <>
            <p className="gate-lead">手抄在纸上，勿截图、勿联网保存</p>
            <ol
              className={`mnemonic-grid${masked ? ' is-shielded' : ''}`}
              onClick={() => {
                if (shield) setPeek(value => !value)
              }}
            >
              {words.map((word, index) => (
                <li key={index} className={`mnemonic-word${masked ? ' is-masked' : ''}`}>
                  <span>{index + 1}</span>
                  <span>{word}</span>
                </li>
              ))}
            </ol>
            <div className="mnemonic-actions">
              <button
                className="mnemonic-action"
                type="button"
                onClick={() => {
                  void copyText(words.join(' ')).then(() => setCopied(true))
                }}
              >
                {copied ? '已复制' : '复制助记词'}
              </button>
              <button
                className={`mnemonic-action${shield ? ' is-on' : ''}`}
                type="button"
                aria-pressed={shield}
                onClick={() => {
                  setShield(value => !value)
                  setPeek(false)
                }}
              >
                {shield ? '防截图已开' : '防截图'}
              </button>
            </div>
            <button className="lock-btn" type="button" onClick={() => { setError(''); setStage('quiz') }}>
              {forced ? '我已手抄，开始核对' : '开始核对'}
            </button>
            {!forced && onBack ? (
              <button className="gate-text-btn" type="button" onClick={onBack}>返回</button>
            ) : null}
          </>
        ) : (
          <>
            <p className="gate-lead">第 {position + 1} 个单词 · {Math.min(step + 1, quiz.length)}/{quiz.length}</p>
            <div className="mnemonic-slots" aria-label={`${quiz.length} 步核对`}>
              {quiz.map((pos, index) => (
                <span
                  key={pos}
                  className={`mnemonic-slot${index === step ? ' is-active' : ''}${index < step ? ' is-filled' : ''}`}
                >
                  {index < step ? answers[index] : index + 1}
                </span>
              ))}
            </div>
            <div className="mnemonic-choices">
              {choices.map((word, index) => (
                <button key={`${index}-${word}`} className="mnemonic-choice" type="button" onClick={() => choose(word)}>
                  {word}
                </button>
              ))}
            </div>
            {error ? <div className="lock-err">{error}</div> : null}
            {!forced && onBack ? (
              <button className="gate-text-btn" type="button" onClick={onBack}>返回</button>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
