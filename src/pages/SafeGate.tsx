import { useState } from 'react'
import { createSafe, hasSafe, unlockSafe } from '../lib/safe'
import { isBackupDone, markBackupDone, markNeedsBackup, needsBackup } from '../lib/backup'
import { recordUnlockFailure, recordUnlockSuccess } from '../lib/lockout'
import { useLockout } from '../components/useLockout'
import MnemonicBackup from '../components/MnemonicBackup'

type Props = {
  onBack: () => void
  onUnlock: () => void
}

export default function SafeGate({ onBack, onUnlock }: Props) {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const exists = hasSafe()
  const [backupWords, setBackupWords] = useState<string[] | null>(null)
  const lockout = useLockout('safe')
  const status = exists ? lockout.message : ''

  const openVault = (phrase: string) => {
    if (needsBackup('safe') && !isBackupDone('safe')) {
      setBackupWords(phrase.trim().split(/\s+/))
      return
    }
    onUnlock()
  }

  const submit = async () => {
    if (busy || !pw || (exists && lockout.locked)) return
    setBusy(true)
    try {
      if (exists) {
        const phrase = await unlockSafe(pw)
        recordUnlockSuccess('safe')
        lockout.refresh()
        openVault(phrase)
      } else {
        const phrase = await createSafe(pw)
        markNeedsBackup('safe')
        openVault(phrase)
      }
    } catch {
      if (exists) {
        recordUnlockFailure('safe')
        lockout.refresh()
      }
      setPw('')
    } finally {
      setBusy(false)
    }
  }

  if (backupWords) {
    return (
      <MnemonicBackup
        words={backupWords}
        title="备份量子金库助记词"
        forced
        onDone={() => {
          markBackupDone('safe')
          setBackupWords(null)
          onUnlock()
        }}
      />
    )
  }

  return (
    <div className="subpage safe-gate-page">
      <div className="vault-watermark" aria-hidden>
        <img src="/vault_garuda.png" alt="" draggable={false} />
      </div>
      <header className="sub-top">
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">量子隧道</h1>
      </header>
      <main className="sub-body safe-gate">
        <p className="safe-sub">独立金库 · 与主库隔离</p>
        <input
          className={`lock-input${status ? ' is-err' : ''}`}
          type="password"
          value={pw}
          disabled={busy || (exists && lockout.locked)}
          onChange={e => setPw(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') void submit() }}
          placeholder={exists ? '输入金库密码' : '设置金库密码'}
          autoComplete="current-password"
        />
        {status ? <div className="lock-err">{status}</div> : null}
        <button className="lock-btn" type="button" disabled={busy || !pw || (exists && lockout.locked)} onClick={() => void submit()}>
          {exists ? '解锁' : '创建'}
        </button>
      </main>
    </div>
  )
}
