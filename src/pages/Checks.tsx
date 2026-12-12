import { useState } from 'react'
import CreateCheck from './CreateCheck'

type Props = { onBack: () => void }

export default function Checks({ onBack }: Props) {
  const [creating, setCreating] = useState(false)

  if (creating) {
    return <CreateCheck onBack={() => setCreating(false)} />
  }

  return (
    <div className="subpage check-list">
      <header className="sub-top">
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">量子支票</h1>
      </header>
      <main className="sub-body">
        <p className="sub-placeholder">暂无支票</p>
      </main>
      <div className="check-list-bar">
        <button type="button" className="check-next" onClick={() => setCreating(true)}>
          新建量子支票
        </button>
      </div>
    </div>
  )
}
