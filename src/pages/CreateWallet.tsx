import { useState } from 'react'
import PinPad from '../components/PinPad'
import { shareEncryptedVault } from '../lib/icloudBackup'
import { isCustomPassword, markAuthMode, type AuthMode } from '../lib/pin'
import { save } from '../lib/store'
import { createVault, readMnemonic, type Vault } from '../lib/vault'
import { markNeedsBackup } from '../lib/backup'

type Step = 'secret' | 'confirm' | 'options' | 'export' | 'export-confirm' | 'icloud' | 'hardware'

type Props = {
  onMnemonicReady: (payload: { vault: Vault; mnemonic: string; pin: string }) => void
  onIcloudReady: (payload: { vault: Vault; pin: string }) => void
}

const HARDWARE = ['Ledger', 'OneKey', 'Keystone'] as const

function BackIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Chevron() {
  return (
    <svg className="create-option-chevron" width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function CreateWallet({ onMnemonicReady, onIcloudReady }: Props) {
  const [step, setStep] = useState<Step>('secret')
  const [authMode, setAuthMode] = useState<AuthMode>('pin4')
  const [secret, setSecret] = useState('')
  const [confirm, setConfirm] = useState('')
  const [exportPw, setExportPw] = useState('')
  const [exportConfirm, setExportConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [vault, setVault] = useState<Vault | null>(null)
  const [shareNote, setShareNote] = useState('')

  const createEncrypted = async () => {
    const created = await createVault(secret, 0, authMode)
    save('main', created.vault)
    markAuthMode(authMode)
    return created
  }

  const chooseMnemonic = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      const created = await createEncrypted()
      markNeedsBackup('main')
      onMnemonicReady({ vault: created.vault, mnemonic: created.mnemonic, pin: secret })
    } catch {
      setErr('创建失败，请重试')
      setBusy(false)
    }
  }

  const chooseExport = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      const created = await createEncrypted()
      setVault(created.vault)
      setExportPw('')
      setExportConfirm('')
      setStep('export')
    } catch {
      setErr('创建失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  const finishExportPassword = () => {
    if (!isCustomPassword(exportPw)) {
      setErr('导出密码至少 8 位')
      return
    }
    setErr('')
    setExportConfirm('')
    setStep('export-confirm')
  }

  const confirmExportPassword = async () => {
    if (!vault || busy) return
    if (exportConfirm !== exportPw) {
      setErr('两次导出密码不一致')
      setExportConfirm('')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const mnemonic = await readMnemonic(vault, secret)
      const result = await shareEncryptedVault(mnemonic, exportPw, vault.addr)
      setExportPw('')
      setExportConfirm('')
      setStep('icloud')
      if (result === 'cancelled') {
        setShareNote('尚未完成保存。请再次导出加密备份文件。存储位置由您自行选择。')
      } else if (result === 'shared') {
        setShareNote('加密备份文件已导出。可存到 iCloud 或任何网盘，由您自行决定。')
      } else {
        setShareNote('已下载加密备份文件。可存到 iCloud 或任何网盘。')
      }
    } catch {
      setErr('导出失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  const retryShare = async () => {
    if (!vault || busy) return
    setExportPw('')
    setExportConfirm('')
    setErr('')
    setStep('export')
  }

  const resetSecret = () => {
    setConfirm('')
    setSecret('')
    setErr('')
    setStep('secret')
  }

  const switchMode = (mode: AuthMode) => {
    setAuthMode(mode)
    resetSecret()
  }

  if (step === 'hardware') {
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button type="button" className="pin-back" onClick={() => setStep('options')} aria-label="返回">
            <BackIcon />
          </button>
          <h1>创建钱包</h1>
        </header>
        <div className="gate-card create-follow">
          <h2 className="create-heading">连接硬件钱包</h2>
          <p className="create-lead">选择设备类型。当前仅提供入口说明。</p>
          <div className="create-hw-list">
            {HARDWARE.map(name => (
              <div key={name} className="create-hw-item">{name}</div>
            ))}
          </div>
          <p className="create-hw-note">硬件钱包蓝牙/二维码签名连接即将开放</p>
          <button className="lock-btn" type="button" onClick={() => setStep('options')}>
            返回选择其他方式
          </button>
        </div>
      </div>
    )
  }

  if ((step === 'export' || step === 'export-confirm') && vault) {
    const confirming = step === 'export-confirm'
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button
            type="button"
            className="pin-back"
            onClick={() => {
              setErr('')
              if (confirming) {
                setExportConfirm('')
                setStep('export')
                return
              }
              setStep('options')
            }}
            aria-label="返回"
          >
            <BackIcon />
          </button>
          <h1>创建钱包</h1>
        </header>
        <div className="gate-card create-follow">
          <h2 className="create-heading">{confirming ? '确认导出密码' : '设置导出密码'}</h2>
          <p className="create-lead">
            导出密码独立于钱包解锁密码，恢复 .trvault 文件时必须使用。请至少 8 位。
          </p>
          <input
            className={`lock-input create-pass${err ? ' is-err' : ''}`}
            type="password"
            value={confirming ? exportConfirm : exportPw}
            onChange={e => {
              setErr('')
              if (confirming) setExportConfirm(e.target.value)
              else setExportPw(e.target.value)
            }}
            onKeyDown={e => {
              if (e.key !== 'Enter') return
              if (confirming) void confirmExportPassword()
              else finishExportPassword()
            }}
            placeholder={confirming ? '再次输入导出密码' : '至少 8 位导出密码'}
            autoComplete="new-password"
          />
          {err ? <div className="lock-err">{err}</div> : null}
          <button
            className="lock-btn"
            type="button"
            disabled={busy || (confirming ? !exportConfirm : !exportPw)}
            onClick={() => {
              if (confirming) void confirmExportPassword()
              else finishExportPassword()
            }}
          >
            {confirming ? '确认并导出' : '下一步'}
          </button>
        </div>
      </div>
    )
  }

  if (step === 'icloud' && vault) {
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button type="button" className="pin-back" onClick={() => setStep('options')} aria-label="返回">
            <BackIcon />
          </button>
          <h1>创建钱包</h1>
        </header>
        <div className="gate-card create-follow">
          <h2 className="create-heading">导出加密备份文件</h2>
          <p className="create-lead">
            加密备份文件，可存到 iCloud 或任何网盘。文件在本地加密，存放位置由您自行选择。
          </p>
          {shareNote ? <p className="create-share-note">{shareNote}</p> : null}
          {err ? <div className="lock-err">{err}</div> : null}
          <button className="lock-btn" type="button" disabled={busy} onClick={() => void retryShare()}>
            再次导出加密备份文件
          </button>
          <button
            className="lock-btn create-secondary"
            type="button"
            disabled={busy}
            onClick={() => onIcloudReady({ vault, pin: secret })}
          >
            已保存，进入钱包
          </button>
        </div>
      </div>
    )
  }

  if (step === 'options') {
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button type="button" className="pin-back" onClick={resetSecret} aria-label="返回">
            <BackIcon />
          </button>
          <h1>创建钱包</h1>
        </header>
        <div className="create-options">
          <h2 className="create-heading">选择一种备份方式</h2>
          <p className="create-lead">
            主库将使用刚才设置的{authMode === 'pin4' ? ' 4 位密码' : '自定义密码'}加密。
          </p>
          {err ? <div className="lock-err">{err}</div> : null}
          <button className="create-option is-featured" type="button" disabled={busy} onClick={() => void chooseMnemonic()}>
            <span className="create-option-copyblock">
              <span className="create-option-kicker">推荐 · 带验证</span>
              <span className="create-option-title">助记词创建</span>
              <span className="create-option-copy">生成 12 个助记词，手抄后完成填空核对，通过后进入钱包。</span>
            </span>
            <Chevron />
          </button>
          <button className="create-option" type="button" disabled={busy} onClick={() => void chooseExport()}>
            <span className="create-option-copyblock">
              <span className="create-option-kicker">加密备份</span>
              <span className="create-option-title">导出加密备份文件</span>
              <span className="create-option-copy">加密备份文件，可存到 iCloud 或任何网盘</span>
            </span>
            <Chevron />
          </button>
          <button className="create-option" type="button" disabled={busy} onClick={() => { setErr(''); setStep('hardware') }}>
            <span className="create-option-copyblock">
              <span className="create-option-kicker">外部设备</span>
              <span className="create-option-title">连接硬件钱包</span>
              <span className="create-option-copy">Ledger、OneKey、Keystone。蓝牙与二维码签名即将开放。</span>
            </span>
            <Chevron />
          </button>
        </div>
      </div>
    )
  }

  const confirming = step === 'confirm'
  const passwordMode = authMode === 'password'

  return (
    <div className="pin-screen">
      <header className="pin-top">
        <button
          type="button"
          className="pin-back"
          onClick={() => {
            if (confirming) resetSecret()
          }}
          aria-label="返回"
        >
          <BackIcon />
        </button>
        <h1>创建钱包</h1>
      </header>
      <div className="lock-watermark" aria-hidden>
        <img src="/entry_arms.svg" alt="" draggable={false} />
      </div>
      <div className="pin-body">
        <h2 className="pin-heading">
          {passwordMode
            ? (confirming ? '确认自定义密码' : '设置自定义密码')
            : (confirming ? '确认 4 位密码' : '设置 4 位密码')}
        </h2>
        <p className="pin-lead">
          {passwordMode
            ? (confirming ? '请再次输入以确认自定义密码' : '请设置至少 8 位的自定义密码')
            : (confirming ? '请再次输入以确认 4 位密码' : '为您的钱包设置 4 位安全访问密码')}
        </p>
        {passwordMode ? (
          <div className="create-pass-wrap">
            <input
              className={`lock-input create-pass${err ? ' is-err' : ''}`}
              type="password"
              value={confirming ? confirm : secret}
              onChange={e => {
                setErr('')
                if (confirming) setConfirm(e.target.value)
                else setSecret(e.target.value)
              }}
              onKeyDown={e => {
                if (e.key !== 'Enter') return
                if (!confirming) {
                  if (!isCustomPassword(secret)) {
                    setErr('自定义密码至少 8 位')
                    return
                  }
                  setConfirm('')
                  setStep('confirm')
                  return
                }
                if (confirm !== secret) {
                  setErr('两次密码不一致，请重新确认')
                  setConfirm('')
                  return
                }
                setStep('options')
              }}
              placeholder={confirming ? '再次输入自定义密码' : '至少 8 位自定义密码'}
              autoComplete="new-password"
            />
            <button
              className="lock-btn"
              type="button"
              disabled={busy || (confirming ? !confirm : !secret)}
              onClick={() => {
                if (!confirming) {
                  if (!isCustomPassword(secret)) {
                    setErr('自定义密码至少 8 位')
                    return
                  }
                  setConfirm('')
                  setStep('confirm')
                  return
                }
                if (confirm !== secret) {
                  setErr('两次密码不一致，请重新确认')
                  setConfirm('')
                  return
                }
                setStep('options')
              }}
            >
              {confirming ? '确认' : '下一步'}
            </button>
          </div>
        ) : (
          <PinPad
            value={confirming ? confirm : secret}
            error={Boolean(err)}
            disabled={busy}
            onChange={value => {
              setErr('')
              if (confirming) {
                setConfirm(value)
                if (value.length === 4) {
                  if (value !== secret) {
                    setErr('两次密码不一致，请重新确认')
                    setConfirm('')
                    return
                  }
                  setStep('options')
                }
                return
              }
              setSecret(value)
              if (value.length === 4) {
                setConfirm('')
                setStep('confirm')
              }
            }}
          />
        )}
        {err ? <div className="lock-err pin-err">{err}</div> : null}
        <button
          className="create-mode-toggle"
          type="button"
          onClick={() => switchMode(passwordMode ? 'pin4' : 'password')}
        >
          {passwordMode ? '改用 4 位密码' : '自定义密码（更安全）'}
        </button>
      </div>
      <p className="pin-foot">请妥善保管您的密码，切勿泄露</p>
    </div>
  )
}
