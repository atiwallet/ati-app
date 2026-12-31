import { useState } from 'react'
import PinPad from './PinPad'
import { useI18n } from './I18nProvider'
import { readActiveEvmIndex } from '../lib/evmAccounts'
import { isPinMode } from '../lib/pin'
import { getActiveVaultKind } from '../lib/session'
import {
  approvedCount,
  thresholdMet,
  type SharedKeyPolicy,
  type SharedKeyRole,
} from '../lib/sharedKey'
import { load } from '../lib/store'
import { unlock, unlockWatch, vaultIsWatch, type Vault } from '../lib/vault'

const ROLE_KEY: Record<SharedKeyRole, 'sharedKeyDevice' | 'sharedKeyGuardian' | 'sharedKeyAti'> = {
  device: 'sharedKeyDevice',
  guardian: 'sharedKeyGuardian',
  ati: 'sharedKeyAti',
}

async function verifyDeviceSecret(secret: string): Promise<boolean> {
  const kind = getActiveVaultKind()
  const vault = load(kind === 'decoy' ? 'decoy' : 'main') as Vault | null
  if (!vault || !secret) return false
  try {
    if (vaultIsWatch(vault)) await unlockWatch(vault, secret)
    else await unlock(vault, secret, readActiveEvmIndex())
    return true
  } catch {
    return false
  }
}

export default function SharedKeyGate({
  policy,
  approved,
  onApproved,
  lead,
}: {
  policy: SharedKeyPolicy
  approved: string[]
  onApproved: (ids: string[]) => void
  lead: string
}) {
  const { t } = useI18n()
  const pinMode = isPinMode()
  const [deviceId, setDeviceId] = useState<string | null>(null)
  const [secret, setSecret] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const count = approvedCount(policy, approved)
  const met = thresholdMet(policy, approved)

  const mark = (id: string) => {
    if (approved.includes(id)) return
    onApproved([...approved, id])
  }

  const approve = (id: string, role: SharedKeyRole) => {
    setErr('')
    if (role === 'device') {
      setSecret('')
      setDeviceId(id)
      return
    }
    mark(id)
  }

  const submitDevice = async (value = secret) => {
    const device = policy.signers.find(signer => signer.id === deviceId && signer.role === 'device' && !approved.includes(signer.id))
    if (!device || busy) return
    setBusy(true)
    const ok = await verifyDeviceSecret(value)
    setBusy(false)
    if (!ok) {
      setErr(t('sharedKeyDeviceFailed'))
      setSecret('')
      return
    }
    mark(device.id)
    setDeviceId(null)
    setSecret('')
  }

  return (
    <section className="shared-key-gate" data-testid="shared-key-gate">
      <p className="settings-hint">{lead}</p>
      <p className="shared-key-progress" data-testid="shared-key-progress">
        {t('sharedKeyProgress', { count, need: policy.m })}
      </p>
      <ul className="shared-key-signers">
        {policy.signers.map((signer, index) => {
          const done = approved.includes(signer.id)
          return (
            <li key={signer.id}>
              <button
                type="button"
                className={`settings-row${done ? ' is-approved' : ''}`}
                data-testid={`shared-key-approve-${signer.role}`}
                disabled={done || met}
                onClick={() => approve(signer.id, signer.role)}
              >
                <span className="settings-row-label">
                  {t(ROLE_KEY[signer.role])} {index + 1}
                </span>
                <span className="settings-row-value">{done ? t('sharedKeyAgreed') : t('sharedKeyAgree')}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {deviceId ? (
        <div className="shared-key-device" data-testid="shared-key-device">
          <p className="settings-hint">{t('sharedKeyDeviceLead')}</p>
          {pinMode ? (
            <PinPad
              value={secret}
              onChange={value => {
                setErr('')
                setSecret(value)
                if (value.length === 4) void submitDevice(value)
              }}
              disabled={busy}
              error={Boolean(err)}
            />
          ) : (
            <>
              <input
                className={`lock-input${err ? ' is-err' : ''}`}
                type="password"
                value={secret}
                autoComplete="current-password"
                onChange={e => {
                  setErr('')
                  setSecret(e.target.value)
                }}
              />
              <button className="lock-btn" type="button" disabled={busy || !secret} onClick={() => void submitDevice()}>
                {t('confirm')}
              </button>
            </>
          )}
          {err ? <p className="poison-warning" role="alert">{err}</p> : null}
          <button
            type="button"
            className="settings-row"
            onClick={() => {
              setDeviceId(null)
              setSecret('')
              setErr('')
            }}
          >
            <span className="settings-row-label">{t('back')}</span>
          </button>
        </div>
      ) : null}
    </section>
  )
}
