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

  if (step === 'hardware') {
    return (
      <div className="gate-screen create-screen">
        <div className="gate-card">
          <h1 className="gate-title">连接硬件钱包</h1>
          <p className="gate-lead">选择设备类型。当前仅提供入口说明。</p>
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
      <div className="gate-screen create-screen">
        <div className="gate-card">
          <h1 className="gate-title">上传到 iCloud</h1>
          <p className="gate-lead">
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
      <div className="gate-screen create-screen">
        <div className="gate-card">
          <h1 className="gate-title">创建钱包</h1>
          <p className="gate-lead">选择一种备份方式。主库将使用刚才设置的 4 位密码加密。</p>
          {err ? <div className="lock-err">{err}</div> : null}
          <button className="create-option" type="button" disabled={busy} onClick={() => void chooseMnemonic()}>
            <span className="create-option-kicker">推荐 · 带验证</span>
            <span className="create-option-title">助记词创建</span>
            <span className="create-option-copy">生成 12 个助记词，手抄后完成填空核对，通过后进入钱包。</span>
          </button>
          <button className="create-option" type="button" disabled={busy} onClick={() => void chooseIcloud()}>
            <span className="create-option-kicker">加密备份</span>
            <span className="create-option-title">上传到 iCloud</span>
            <span className="create-option-copy">导出加密的 .trvault 文件，保存到 iCloud 云盘。之后仍可在设置中查看助记词。</span>
          </button>
          <button className="create-option" type="button" disabled={busy} onClick={() => { setErr(''); setStep('hardware') }}>
            <span className="create-option-kicker">外部设备</span>
            <span className="create-option-title">连接硬件钱包</span>
            <span className="create-option-copy">Ledger、OneKey、Keystone。蓝牙与二维码签名即将开放。</span>
          </button>
        </div>
      </div>
    )
  }

  const confirming = step === 'confirm'
  return (
    <div className="lock create-pin-screen">
      <div className="lock-watermark" aria-hidden>
        <img src="/entry_arms.svg" alt="" draggable={false} />
      </div>
      <div className="lock-inner">
        <h1 className="create-title">创建钱包</h1>
        <p className="create-sub">{confirming ? '再输入一次确认' : '设置 4 位密码'}</p>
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
        {err ? <div className="lock-err">{err}</div> : null}
        {confirming ? (
          <button
            className="gate-text-btn"
            type="button"
            onClick={() => {
              setConfirm('')
              setPin('')
              setErr('')
              setStep('pin')
            }}
          >
            重新设置
          </button>
        ) : null}
      </div>
    </div>
  )
}
