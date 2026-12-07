import { useState } from 'react'
import { saveTunnelVisible } from '../lib/ui'

type Props = {
  onBack: () => void
  tunnelVisible: boolean
  onTunnelVisible: (on: boolean) => void
}

export default function Settings({ onBack, tunnelVisible, onTunnelVisible }: Props) {
  const [on, setOn] = useState(tunnelVisible)

  return (
    <div className="subpage">
      <header className="sub-top">
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">设置</h1>
      </header>
      <main className="sub-body settings-body">
        <div className="settings-group">
          <div className="settings-group-title">安全</div>
          <label className="settings-row">
            <span className="settings-row-label">显示量子隧道入口</span>
            <input
              className="settings-switch"
              type="checkbox"
              checked={on}
              onChange={e => {
                const v = e.target.checked
                setOn(v)
                saveTunnelVisible(v)
                onTunnelVisible(v)
              }}
            />
          </label>
        </div>
      </main>
    </div>
  )
}
