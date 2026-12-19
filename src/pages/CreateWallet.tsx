import { useState } from 'react'
import PinPad from '../components/PinPad'
import { shareEncryptedVault } from '../lib/icloudBackup'
import { markPinMode } from '../lib/pin'
import { save } from '../lib/store'
import { createVault, type Vault } from '../lib/vault'
import { markNeedsBackup } from '../lib/backup'

type Step = 'pin' | 'confirm' | 'options' | 'icloud' | 'hardware'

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
  const [step, setStep] = useState<Step>('pin')
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [vault, setVault] = useState<Vault | null>(null)
  const [shareNote, setShareNote] = useState('')

  const createEncrypted = async () => {
    const created = await createVault(pin, 0)
    save('main', created.vault)
    markPinMode()
    return created
  }

  const chooseMnemonic = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      const created = await createEncrypted()
      markNeedsBackup('main')
      onMnemonicReady({ vault: created.vault, mnemonic: created.mnemonic, pin })
    } catch {
      setErr('创建失败，请重试')
      setBusy(false)
    }
  }

  const chooseIcloud = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      const created = await createEncrypted()
      setVault(created.vault)
      setShareNote('点下方按钮导出加密备份，并选择存储到“文件” → iCloud 云盘。')
      setStep('icloud')
    } catch {
      setErr('创建失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  const retryShare = async () => {
    if (!vault || busy) return
    setBusy(true)
    try {
      const result = await shareEncryptedVault(vault)
      if (result === 'cancelled') {
        setShareNote('尚未完成保存。请再次导出，并选择存储到“文件” → iCloud 云盘。')
      } else if (result === 'shared') {
        setShareNote('若已保存到 iCloud 云盘，即可进入钱包。')
      } else {
        setShareNote('已下载加密备份文件。请把它存到“文件” → iCloud 云盘。')
      }
    } finally {
      setBusy(false)
    }
  }

  const resetPin = () => {
    setConfirm('')
    setPin('')
    setErr('')
    setStep('pin')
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
          <h2 className="create-heading">上传到 iCloud</h2>
          <p className="create-lead">
            已生成加密备份文件，不含明文助记词。请选择「存储到“文件” → iCloud 云盘」。
          </p>
          {shareNote ? <p className="create-share-note">{shareNote}</p> : null}
          {err ? <div className="lock-err">{err}</div> : null}
          <button className="lock-btn" type="button" disabled={busy} onClick={() => void retryShare()}>
            导出到 iCloud
          </button>
          <button
            className="lock-btn create-secondary"
            type="button"
            disabled={busy}
            onClick={() => onIcloudReady({ vault, pin })}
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
          <button type="button" className="pin-back" onClick={resetPin} aria-label="返回">
            <BackIcon />
          </button>
          <h1>创建钱包</h1>
        </header>
        <div className="create-options">
          <h2 className="create-heading">选择一种备份方式</h2>
          <p className="create-lead">主库将使用刚才设置的 4 位密码加密。</p>
          {err ? <div className="lock-err">{err}</div> : null}
          <button className="create-option is-featured" type="button" disabled={busy} onClick={() => void chooseMnemonic()}>
            <span className="create-option-copyblock">
              <span className="create-option-kicker">推荐 · 带验证</span>
              <span className="create-option-title">助记词创建</span>
              <span className="create-option-copy">生成 12 个助记词，手抄后完成填空核对，通过后进入钱包。</span>
            </span>
            <Chevron />
          </button>
          <button className="create-option" type="button" disabled={busy} onClick={() => void chooseIcloud()}>
            <span className="create-option-copyblock">
              <span className="create-option-kicker">加密备份</span>
              <span className="create-option-title">上传到 iCloud</span>
              <span className="create-option-copy">导出加密的 .trvault 文件，保存到 iCloud 云盘。之后仍可在设置中查看助记词。</span>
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
  return (
    <div className="pin-screen">
      <header className="pin-top">
        <button
          type="button"
          className="pin-back"
          onClick={() => {
            if (confirming) resetPin()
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
        <h2 className="pin-heading">{confirming ? '确认 4 位密码' : '设置 4 位密码'}</h2>
        <p className="pin-lead">{confirming ? '请再次输入以确认 4 位密码' : '为您的钱包设置 4 位安全访问密码'}</p>
        <PinPad
          value={confirming ? confirm : pin}
          error={Boolean(err)}
          disabled={busy}
          onChange={value => {
            setErr('')
            if (confirming) {
              setConfirm(value)
              if (value.length === 4) {
                if (value !== pin) {
                  setErr('两次密码不一致，请重新确认')
                  setConfirm('')
                  return
                }
                setStep('options')
              }
              return
            }
            setPin(value)
            if (value.length === 4) {
              setConfirm('')
              setStep('confirm')
            }
          }}
        />
        {err ? <div className="lock-err pin-err">{err}</div> : null}
      </div>
      <p className="pin-foot">请妥善保管您的密码，切勿泄露</p>
    </div>
  )
}
