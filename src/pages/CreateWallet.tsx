import { useState } from 'react'
import PinPad from '../components/PinPad'
import LanguagePicker from '../components/LanguagePicker'
import { useI18n } from '../components/I18nProvider'
import { shareEncryptedVault } from '../lib/icloudBackup'
import {
  detectMnemonicLang,
  normalizeMnemonic,
  normalizePrivateKey,
} from '../lib/mnemonic'
import { isCustomPassword, markAuthMode, type AuthMode } from '../lib/pin'
import { passphraseReady } from '../lib/passphrase'
import { load, save } from '../lib/store'
import {
  createVault,
  createVaultFromMnemonic,
  createVaultFromPrivateKey,
  createWatchVault,
  readMnemonic,
  type Vault,
} from '../lib/vault'
import { markBackupDone, markNeedsBackup } from '../lib/backup'
import { resetEvmWalletState } from '../lib/evmAccounts'

type Step =
  | 'secret'
  | 'confirm'
  | 'passphrase'
  | 'options'
  | 'export'
  | 'export-confirm'
  | 'icloud'
  | 'hardware'
  | 'import'
  | 'import-secret'
  | 'import-confirm'
  | 'watch'
  | 'watch-secret'
  | 'watch-confirm'

type Props = {
  onMnemonicReady: (payload: { vault: Vault; mnemonic: string; pin: string }) => void
  onIcloudReady: (payload: { vault: Vault; pin: string }) => void
  onImportReady: (payload: { vault: Vault; pin: string }) => void
  /** From lock screen: import mnemonic / private key into this device. */
  restoreOnly?: boolean
  watchOnly?: boolean
  onCancelRestore?: () => void
  onWatchReady?: (payload: { vault: Vault; pin: string }) => void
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

export default function CreateWallet({
  onMnemonicReady,
  onIcloudReady,
  onImportReady,
  restoreOnly = false,
  watchOnly = false,
  onCancelRestore,
  onWatchReady,
}: Props) {
  const { t } = useI18n()
  const [step, setStep] = useState<Step>(watchOnly ? 'watch' : restoreOnly ? 'import' : 'secret')
  const [watchAddress, setWatchAddress] = useState('')
  const replacingWallet = Boolean(load('main'))
  const [authMode, setAuthMode] = useState<AuthMode>('pin4')
  const [secret, setSecret] = useState('')
  const [confirm, setConfirm] = useState('')
  const [exportPw, setExportPw] = useState('')
  const [exportConfirm, setExportConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [vault, setVault] = useState<Vault | null>(null)
  const [shareNote, setShareNote] = useState('')
  const [importKind, setImportKind] = useState<'mnemonic' | 'privateKey'>('mnemonic')
  const [importSecret, setImportSecret] = useState('')
  const [importPassphrase, setImportPassphrase] = useState('')
  const [passphraseOn, setPassphraseOn] = useState(false)
  const [passphrase, setPassphrase] = useState('')
  const [passphraseConfirm, setPassphraseConfirm] = useState('')
  const [passphraseConfirmAgain, setPassphraseConfirmAgain] = useState('')

  const activePassphrase = passphraseOn ? passphrase : ''

  const createEncrypted = async () => {
    const { resetEvmWalletState } = await import('../lib/evmAccounts')
    resetEvmWalletState()
    const created = await createVault(secret, 0, authMode, activePassphrase)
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
      await onMnemonicReady({ vault: created.vault, mnemonic: created.mnemonic, pin: secret })
    } catch {
      setErr(t('createFailed'))
    } finally {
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
      setErr(t('createFailed'))
    } finally {
      setBusy(false)
    }
  }

  const finishExportPassword = () => {
    if (!isCustomPassword(exportPw)) {
      setErr(t('exportPasswordMin'))
      return
    }
    setErr('')
    setExportConfirm('')
    setStep('export-confirm')
  }

  const confirmExportPassword = async () => {
    if (!vault || busy) return
    if (exportConfirm !== exportPw) {
      setErr(t('exportPasswordsMismatch'))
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
      if (result === 'cancelled') setShareNote(t('shareCancelled'))
      else if (result === 'shared') setShareNote(t('shareShared'))
      else setShareNote(t('shareDownloaded'))
    } catch {
      setErr(t('exportFailed'))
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

  const finishWatch = async () => {
    if (busy) return
    const { parseWatchAddress } = await import('../lib/watchAddress')
    const parsed = parseWatchAddress(watchAddress)
    if (!parsed) {
      setErr(t('invalidWatchAddress'))
      setBusy(false)
      return
    }
    setBusy(true)
    setErr('')
    try {
      const nextVault = await createWatchVault(parsed.kind, parsed.address, secret, authMode)
      save('main', nextVault)
      markAuthMode(authMode)
      markBackupDone('main')
      onWatchReady?.({ vault: nextVault, pin: secret })
    } catch {
      setErr(t('createFailed'))
      setBusy(false)
    }
  }

  const finishImport = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      const { resetEvmWalletState } = await import('../lib/evmAccounts')
      resetEvmWalletState()
      let nextVault: Vault
      if (importKind === 'mnemonic') {
        const phrase = normalizeMnemonic(importSecret)
        const lang = detectMnemonicLang(phrase)
        if (!lang) {
          setErr(t('invalidMnemonic'))
          setBusy(false)
          return
        }
        const created = await createVaultFromMnemonic(phrase, secret, 0, authMode, lang, importPassphrase)
        nextVault = created.vault
        markBackupDone('main')
      } else {
        const key = normalizePrivateKey(importSecret)
        if (!key) {
          setErr(t('invalidPrivateKey'))
          setBusy(false)
          return
        }
        nextVault = await createVaultFromPrivateKey(key, secret, authMode)
        markBackupDone('main')
      }
      save('main', nextVault)
      markAuthMode(authMode)
      await onImportReady({ vault: nextVault, pin: secret })
    } catch {
      setErr(t('createFailed'))
    } finally {
      setBusy(false)
    }
  }

  if (step === 'import') {
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button
            type="button"
            className="pin-back"
            onClick={() => (restoreOnly ? onCancelRestore?.() : setStep('secret'))}
            aria-label={t('back')}
          >
            <BackIcon />
          </button>
          <h1>{importKind === 'mnemonic' ? t('loginWithMnemonic') : t('importWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="gate-card create-follow">
          <p className="create-lead">{importKind === 'mnemonic' ? t('loginWithMnemonicLead') : t('importLead')}</p>
          {replacingWallet ? <p className="create-lead">{t('replaceWalletWarning')}</p> : null}
          <div className="import-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              className={`import-tab${importKind === 'mnemonic' ? ' is-on' : ''}`}
              aria-selected={importKind === 'mnemonic'}
              onClick={() => { setImportKind('mnemonic'); setErr('') }}
            >
              {t('mnemonicPhrase')}
            </button>
            <button
              type="button"
              role="tab"
              className={`import-tab${importKind === 'privateKey' ? ' is-on' : ''}`}
              aria-selected={importKind === 'privateKey'}
              onClick={() => { setImportKind('privateKey'); setErr('') }}
            >
              {t('privateKey')}
            </button>
          </div>
          <textarea
            className={`lock-input import-secret${err ? ' is-err' : ''}`}
            value={importSecret}
            onChange={e => { setImportSecret(e.target.value); setErr('') }}
            placeholder={importKind === 'mnemonic' ? t('mnemonicPlaceholder') : t('privateKeyPlaceholder')}
            autoComplete="off"
            spellCheck={false}
          />
          {importKind === 'mnemonic' ? (
            <input
              className="lock-input create-pass"
              type="password"
              value={importPassphrase}
              onChange={e => { setImportPassphrase(e.target.value); setErr('') }}
              placeholder={t('passphraseImportPlaceholder')}
              autoComplete="off"
            />
          ) : null}
          {err ? <div className="lock-err">{err}</div> : null}
          <button
            className="lock-btn"
            type="button"
            disabled={!importSecret.trim()}
            onClick={() => {
              if (importKind === 'mnemonic') {
                const phrase = normalizeMnemonic(importSecret)
                if (!detectMnemonicLang(phrase)) {
                  setErr(t('invalidMnemonic'))
                  return
                }
              } else if (!normalizePrivateKey(importSecret)) {
                setErr(t('invalidPrivateKey'))
                return
              }
              setSecret('')
              setConfirm('')
              setErr('')
              setStep('import-secret')
            }}
          >
            {t('next')}
          </button>
        </div>
      </div>
    )
  }

  if (step === 'import-secret' || step === 'import-confirm') {
    const confirming = step === 'import-confirm'
    const passwordMode = authMode === 'password'
    return (
      <div className="pin-screen">
        <header className="pin-top">
          <button
            type="button"
            className="pin-back"
            onClick={() => {
              setErr('')
              if (confirming) {
                setConfirm('')
                setStep('import-secret')
                return
              }
              setStep('import')
            }}
            aria-label={t('back')}
          >
            <BackIcon />
          </button>
          <h1>{t('importWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="pin-body">
          <h2 className="pin-heading">
            {passwordMode
              ? (confirming ? t('confirmCustomPassword') : t('setCustomPassword'))
              : (confirming ? t('confirmPin') : t('setPin'))}
          </h2>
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
                placeholder={confirming ? t('customPasswordAgain') : t('customPasswordPlaceholder')}
                autoComplete="new-password"
              />
              <button
                className="lock-btn"
                type="button"
                disabled={busy || (confirming ? !confirm : !secret)}
                onClick={() => {
                  if (!confirming) {
                    if (!isCustomPassword(secret)) {
                      setErr(t('customPasswordMin'))
                      return
                    }
                    setConfirm('')
                    setStep('import-confirm')
                    return
                  }
                  if (confirm !== secret) {
                    setErr(t('passwordsMismatch'))
                    setConfirm('')
                    return
                  }
                  void finishImport()
                }}
              >
                {confirming ? t('confirm') : t('next')}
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
                      setErr(t('passwordsMismatch'))
                      setConfirm('')
                      return
                    }
                    void finishImport()
                  }
                  return
                }
                setSecret(value)
                if (value.length === 4) {
                  setConfirm('')
                  setStep('import-confirm')
                }
              }}
            />
          )}
          {err ? <div className="lock-err pin-err">{err}</div> : null}
          <button
            className="create-mode-toggle"
            type="button"
            onClick={() => {
              setAuthMode(passwordMode ? 'pin4' : 'password')
              setSecret('')
              setConfirm('')
              setErr('')
              setStep('import-secret')
            }}
          >
            {passwordMode ? t('usePin') : t('useCustomPassword')}
          </button>
        </div>
      </div>
    )
  }

  if (step === 'watch') {
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button
            type="button"
            className="pin-back"
            onClick={() => (watchOnly || restoreOnly ? onCancelRestore?.() : setStep('secret'))}
            aria-label={t('back')}
          >
            <BackIcon />
          </button>
          <h1>{t('loginWatchWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="gate-card create-follow">
          <p className="create-lead">{t('loginWatchLead')}</p>
          {replacingWallet ? <p className="create-lead">{t('replaceWalletWarning')}</p> : null}
          <input
            className={`lock-input${err ? ' is-err' : ''}`}
            value={watchAddress}
            onChange={e => { setWatchAddress(e.target.value); setErr('') }}
            placeholder={t('watchAddressPlaceholder')}
            autoComplete="off"
            spellCheck={false}
          />
          {err ? <div className="lock-err">{err}</div> : null}
          <button
            className="lock-btn"
            type="button"
            disabled={!watchAddress.trim()}
            onClick={() => {
              void import('../lib/watchAddress').then(({ parseWatchAddress }) => {
                if (!parseWatchAddress(watchAddress)) {
                  setErr(t('invalidWatchAddress'))
                  return
                }
                setSecret('')
                setConfirm('')
                setErr('')
                setStep('watch-secret')
              })
            }}
          >
            {t('next')}
          </button>
        </div>
      </div>
    )
  }

  if (step === 'watch-secret' || step === 'watch-confirm') {
    const confirming = step === 'watch-confirm'
    const passwordMode = authMode === 'password'
    return (
      <div className="pin-screen">
        <header className="pin-top">
          <button
            type="button"
            className="pin-back"
            onClick={() => {
              setErr('')
              if (confirming) {
                setConfirm('')
                setStep('watch-secret')
                return
              }
              setStep('watch')
            }}
            aria-label={t('back')}
          >
            <BackIcon />
          </button>
          <h1>{t('loginWatchWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="pin-body">
          <h2 className="pin-heading">
            {passwordMode
              ? (confirming ? t('confirmCustomPassword') : t('setCustomPassword'))
              : (confirming ? t('confirmPin') : t('setPin'))}
          </h2>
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
                placeholder={confirming ? t('customPasswordAgain') : t('customPasswordPlaceholder')}
                autoComplete="new-password"
              />
              <button
                className="lock-btn"
                type="button"
                disabled={busy || (confirming ? !confirm : !secret)}
                onClick={() => {
                  if (!confirming) {
                    if (!isCustomPassword(secret)) {
                      setErr(t('customPasswordMin'))
                      return
                    }
                    setConfirm('')
                    setStep('watch-confirm')
                    return
                  }
                  if (confirm !== secret) {
                    setErr(t('passwordsMismatch'))
                    setConfirm('')
                    return
                  }
                  void finishWatch()
                }}
              >
                {confirming ? t('confirm') : t('next')}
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
                      setErr(t('passwordsMismatch'))
                      setConfirm('')
                      return
                    }
                    void finishWatch()
                  }
                  return
                }
                setSecret(value)
                if (value.length === 4) {
                  setConfirm('')
                  setStep('watch-confirm')
                }
              }}
            />
          )}
          {err ? <div className="lock-err pin-err">{err}</div> : null}
          <button
            className="create-mode-toggle"
            type="button"
            onClick={() => {
              setAuthMode(passwordMode ? 'pin4' : 'password')
              setSecret('')
              setConfirm('')
              setErr('')
              setStep('watch-secret')
            }}
          >
            {passwordMode ? t('usePin') : t('useCustomPassword')}
          </button>
        </div>
      </div>
    )
  }

  if (step === 'hardware') {
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button type="button" className="pin-back" onClick={() => setStep('options')} aria-label={t('back')}>
            <BackIcon />
          </button>
          <h1>{t('createWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="gate-card create-follow">
          <h2 className="create-heading">{t('hardwareTitle')}</h2>
          <p className="create-lead">{t('hardwareLead')}</p>
          <div className="create-hw-list">
            {HARDWARE.map(name => (
              <div key={name} className="create-hw-item">{name}</div>
            ))}
          </div>
          <p className="create-hw-note">{t('hardwareSoon')}</p>
          <button className="lock-btn" type="button" onClick={() => setStep('options')}>
            {t('backToOptions')}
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
            aria-label={t('back')}
          >
            <BackIcon />
          </button>
          <h1>{t('createWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="gate-card create-follow">
          <h2 className="create-heading">{confirming ? t('confirmExportPassword') : t('setExportPassword')}</h2>
          <p className="create-lead">{t('exportPasswordLead')}</p>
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
            placeholder={confirming ? t('exportPasswordAgain') : t('exportPasswordPlaceholder')}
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
            {confirming ? t('exportNow') : t('next')}
          </button>
        </div>
      </div>
    )
  }

  if (step === 'icloud' && vault) {
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button type="button" className="pin-back" onClick={() => setStep('options')} aria-label={t('back')}>
            <BackIcon />
          </button>
          <h1>{t('createWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="gate-card create-follow">
          <h2 className="create-heading">{t('exportFileTitle')}</h2>
          <p className="create-lead">{t('exportFileLead')}</p>
          {shareNote ? <p className="create-share-note">{shareNote}</p> : null}
          {err ? <div className="lock-err">{err}</div> : null}
          <button className="lock-btn" type="button" disabled={busy} onClick={() => void retryShare()}>
            {t('exportAgain')}
          </button>
          <button
            className="lock-btn create-secondary"
            type="button"
            disabled={busy}
            onClick={() => onIcloudReady({ vault, pin: secret })}
          >
            {t('savedEnterWallet')}
          </button>
        </div>
      </div>
    )
  }

  if (step === 'passphrase') {
    const confirms = [passphrase, passphraseConfirm, passphraseConfirmAgain]
    const canContinue = passphraseReady(passphraseOn, confirms)
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button
            type="button"
            className="pin-back"
            onClick={() => {
              setErr('')
              setStep('confirm')
            }}
            aria-label={t('back')}
          >
            <BackIcon />
          </button>
          <h1>{t('createWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="gate-card create-follow passphrase-card">
          <h2 className="create-heading">{t('passphraseTitle')}</h2>
          <p className="create-lead">{t('passphraseLead')}</p>
          <label className="settings-row passphrase-toggle">
            <span className="settings-row-label">{t('passphraseToggle')}</span>
            <input
              className="settings-switch"
              type="checkbox"
              checked={passphraseOn}
              onChange={e => {
                const on = e.target.checked
                setPassphraseOn(on)
                setErr('')
                if (!on) {
                  setPassphrase('')
                  setPassphraseConfirm('')
                  setPassphraseConfirmAgain('')
                }
              }}
            />
          </label>
          {passphraseOn ? (
            <>
              <p className="passphrase-warning">{t('passphraseWarning')}</p>
              <p className="passphrase-warning-short">{t('passphraseWarningShort')}</p>
              <input
                className={`lock-input create-pass${err ? ' is-err' : ''}`}
                type="password"
                value={passphrase}
                onChange={e => { setPassphrase(e.target.value); setErr('') }}
                placeholder={t('passphraseEnter')}
                autoComplete="off"
              />
              <input
                className={`lock-input create-pass${err ? ' is-err' : ''}`}
                type="password"
                value={passphraseConfirm}
                onChange={e => { setPassphraseConfirm(e.target.value); setErr('') }}
                placeholder={t('passphraseConfirm')}
                autoComplete="off"
              />
              <input
                className={`lock-input create-pass${err ? ' is-err' : ''}`}
                type="password"
                value={passphraseConfirmAgain}
                onChange={e => { setPassphraseConfirmAgain(e.target.value); setErr('') }}
                placeholder={t('passphraseConfirmAgain')}
                autoComplete="off"
              />
            </>
          ) : null}
          {err ? <div className="lock-err">{err}</div> : null}
          <button
            className="lock-btn"
            type="button"
            disabled={!canContinue}
            onClick={() => {
              if (!passphraseReady(passphraseOn, confirms)) {
                setErr(passphraseOn && !passphrase ? t('passphraseRequired') : t('passphraseMismatch'))
                return
              }
              setErr('')
              setStep('options')
            }}
          >
            {t('next')}
          </button>
        </div>
      </div>
    )
  }

  if (step === 'options') {
    return (
      <div className="create-flow">
        <header className="pin-top">
          <button type="button" className="pin-back" onClick={() => setStep('passphrase')} aria-label={t('back')}>
            <BackIcon />
          </button>
          <h1>{t('createWallet')}</h1>
          <LanguagePicker compact />
        </header>
        <div className="create-options">
          <h2 className="create-heading">{t('chooseBackup')}</h2>
          <p className="create-lead">{t('backupLead')}</p>
          {err ? <div className="lock-err">{err}</div> : null}
          <button className="create-option is-featured" type="button" disabled={busy} onClick={() => void chooseMnemonic()}>
            <span className="create-option-copyblock">
              <span className="create-option-kicker">{t('recommendedVerify')}</span>
              <span className="create-option-title">{t('mnemonicCreate')}</span>
              <span className="create-option-copy">{t('mnemonicCreateCopy')}</span>
            </span>
            <Chevron />
          </button>
          <button className="create-option" type="button" disabled={busy} onClick={() => void chooseExport()}>
            <span className="create-option-copyblock">
              <span className="create-option-kicker">{t('encryptedBackup')}</span>
              <span className="create-option-title">{t('exportVaultFile')}</span>
              <span className="create-option-copy">{t('exportVaultCopy')}</span>
            </span>
            <Chevron />
          </button>
          <button className="create-option" type="button" disabled={busy} onClick={() => { setErr(''); setStep('hardware') }}>
            <span className="create-option-copyblock">
              <span className="create-option-kicker">{t('externalDevice')}</span>
              <span className="create-option-title">{t('connectHardware')}</span>
              <span className="create-option-copy">{t('hardwareCopy')}</span>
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
          aria-label={t('back')}
        >
          <BackIcon />
        </button>
        <h1>{t('createWallet')}</h1>
        <LanguagePicker compact />
      </header>
      <div className="lock-watermark" aria-hidden>
        <img src="/entry_arms.svg" alt="" draggable={false} />
      </div>
      <div className="pin-body">
        <h2 className="pin-heading">
          {passwordMode
            ? (confirming ? t('confirmCustomPassword') : t('setCustomPassword'))
            : (confirming ? t('confirmPin') : t('setPin'))}
        </h2>
        <p className="pin-lead">
          {passwordMode
            ? (confirming ? t('customLeadConfirm') : t('customLeadSet'))
            : (confirming ? t('pinLeadConfirm') : t('pinLeadSet'))}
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
                    setErr(t('customPasswordMin'))
                    return
                  }
                  setConfirm('')
                  setStep('confirm')
                  return
                }
                if (confirm !== secret) {
                  setErr(t('passwordsMismatch'))
                  setConfirm('')
                  return
                }
                setStep('passphrase')
              }}
              placeholder={confirming ? t('customPasswordAgain') : t('customPasswordPlaceholder')}
              autoComplete="new-password"
            />
            <button
              className="lock-btn"
              type="button"
              disabled={busy || (confirming ? !confirm : !secret)}
              onClick={() => {
                if (!confirming) {
                  if (!isCustomPassword(secret)) {
                    setErr(t('customPasswordMin'))
                    return
                  }
                  setConfirm('')
                  setStep('confirm')
                  return
                }
                if (confirm !== secret) {
                  setErr(t('passwordsMismatch'))
                  setConfirm('')
                  return
                }
                setStep('passphrase')
              }}
            >
              {confirming ? t('confirm') : t('next')}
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
                    setErr(t('passwordsMismatch'))
                    setConfirm('')
                    return
                  }
                  setStep('passphrase')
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
          {passwordMode ? t('usePin') : t('useCustomPassword')}
        </button>
        {!confirming ? (
          <>
            <button
              className="create-mode-toggle"
              type="button"
              onClick={() => {
                setErr('')
                setImportSecret('')
                setImportKind('mnemonic')
                setStep('import')
              }}
            >
              {t('loginWithMnemonic')}
            </button>
            <button
              className="create-mode-toggle"
              type="button"
              onClick={() => {
                setErr('')
                setWatchAddress('')
                setStep('watch')
              }}
            >
              {t('loginWatchWallet')}
            </button>
          </>
        ) : null}
      </div>
      <p className="pin-foot">{t('keepPasswordSafe')}</p>
    </div>
  )
}
