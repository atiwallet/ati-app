import { useState } from 'react'

type Props = {
  words: string[]
  title: string
  forced: boolean
  onDone: () => void
  onBack?: () => void
}

function pickQuiz(length: number) {
  const all = Array.from({ length }, (_, index) => index)
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const picked = [...all].sort(() => Math.random() - 0.5).slice(0, 4).sort((a, b) => a - b)
    const consecutive = picked.every((pos, index) => index === 0 || pos === picked[index - 1] + 1)
    if (!consecutive) return [...picked].sort(() => Math.random() - 0.5)
  }
  return [0, 3, 7, 11].sort(() => Math.random() - 0.5)
}

export default function MnemonicBackup({ words, title, forced, onDone, onBack }: Props) {
  const [revealed, setRevealed] = useState(false)
  const [stage, setStage] = useState<'show' | 'quiz'>('show')
  const [quiz] = useState(() => pickQuiz(words.length))
  const [choices] = useState(() => [...words].sort(() => Math.random() - 0.5))
  const [answers, setAnswers] = useState<string[]>([])
  const [error, setError] = useState('')
  const step = answers.length
  const position = quiz[Math.min(step, quiz.length - 1)]

  const choose = (word: string) => {
    const next = [...answers, word]
    if (next.length < quiz.length) {
      setAnswers(next)
      setError('')
      return
    }
    const ok = quiz.every((pos, index) => words[pos] === next[index])
    if (!ok) {
      setAnswers([])
      setError('有单词不正确，请对照纸上的抄写重新核对')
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
            <ol className="mnemonic-grid">
              {words.map((word, index) => (
                <li key={index} className={`mnemonic-word${revealed ? '' : ' is-masked'}`}>
                  <span>{index + 1}</span>
                  <span>{word}</span>
                </li>
              ))}
            </ol>
            <button className="gate-text-btn" type="button" onClick={() => setRevealed(value => !value)}>
              {revealed ? '隐藏助记词' : '显示助记词'}
            </button>
            <button className="lock-btn" type="button" onClick={() => { setError(''); setStage('quiz') }}>
              {forced ? '我已手抄，开始核对' : '开始核对'}
            </button>
            {!forced && onBack ? (
              <button className="gate-text-btn" type="button" onClick={onBack}>返回</button>
            ) : null}
          </>
        ) : (
          <>
            <p className="gate-lead">第 {position + 1} 个单词 · {step + 1}/{quiz.length}</p>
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
