import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import MnemonicBackup from '../components/MnemonicBackup'
import PinPad from '../components/PinPad'
import { hasSafe, readSafeMnemonic } from '../lib/safe'
import { load } from '../lib/store'
import { readMnemonic, type Vault } from '../lib/vault'
import { markBackupDone, type VaultKind } from '../lib/backup'
import { isPinMode, readAuthMode } from '../lib/pin'

type Props = {
  kind: VaultKind
  onBack: () => void
}

export default function VaultBackup({ kind, onBack }: Props) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [words, setWords] = useState<string[] | null>(null)
  const title = kind === 'main' ? '备份助记词' : '备份量子金库助记词'
  const missing = kind === 'safe' && !hasSafe()
  const pinMode = kind === 'main' && (readAuthMode() === 'pin4' || isPinMode())

  const submit = async (value = pw) => {
    if (busy || !value || missing) return
    setBusy(true)
    setErr('')
    try {
      const phrase = kind === 'main'
        ? await readMnemonic(load('main') as Vault, value)
        : await readSafeMnemonic(value)
      setWords(phrase.trim().split(/\s+/))
      setPw('')
    } catch {
      setErr('密码错误')
      setPw('')
    } finally {
      setBusy(false)
    }
  }

  if (words) {
    return (
      <MnemonicBackup
        words={words}
        title={title}
        forced={false}
        onBack={() => {
          setWords(null)
          onBack()
        }}
        onDone={() => {
          markBackupDone(kind)
          setWords(null)
          onBack()
        }}
      />
    )
  }

  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label="返回">
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{title}</h1>
      </header>
      <main className="sub-body safe-gate">
        {missing ? (
          <p className="safe-sub">尚未创建量子金库</p>
        ) : (
          <>
            <p className="safe-sub">输入{kind === 'main' ? '钱包' : '量子金库'}密码后查看助记词</p>
            {pinMode ? (
              <PinPad
                value={pw}
                error={Boolean(err)}
                disabled={busy}
                onChange={value => {
                  setPw(value)
                  setErr('')
                  if (value.length === 4) void submit(value)
                }}
              />
            ) : (
              <input
                className={`lock-input${err ? ' is-err' : ''}`}
                type="password"
                value={pw}
                onChange={e => { setPw(e.target.value); setErr('') }}
                onKeyDown={e => { if (e.key === 'Enter') void submit() }}
                placeholder="密码"
                autoComplete="current-password"
              />
            )}
            {err ? <div className="lock-err">{err}</div> : null}
            {pinMode ? null : (
              <button className="lock-btn" type="button" disabled={busy || !pw} onClick={() => void submit()}>
                查看
              </button>
            )}
          </>
        )}
      </main>
    </div>
  )
}
