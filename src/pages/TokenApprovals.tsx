import { useState } from 'react'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import {
  ensureDemoApprovals,
  getApproval,
  isUnlimitedApproval,
  listApprovals,
  revokeApproval,
  type TokenApproval,
} from '../lib/approvals'

type Props = { onBack: () => void }

export default function TokenApprovals({ onBack }: Props) {
  const { t } = useI18n()
  const [items, setItems] = useState<TokenApproval[]>(() => ensureDemoApprovals())
  const [activeId, setActiveId] = useState<string | null>(null)
  const [revoked, setRevoked] = useState('')
  const active = activeId ? getApproval(activeId) : null

  const refresh = () => setItems(listApprovals())

  const revoke = (id: string) => {
    revokeApproval(id)
    setRevoked(t('revokeDone'))
    setActiveId(null)
    refresh()
  }

  if (active) {
    const unlimited = isUnlimitedApproval(active.amount)
    return (
      <div className="subpage">
        <header className="sub-top">
          <HeaderLogo />
          <button type="button" className="sub-back" onClick={() => setActiveId(null)} aria-label={t('back')}>
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className="sub-title">{t('transactionDetails')}</h1>
        </header>
        <main className="sub-body">
          {unlimited ? (
            <p className="approval-warn" data-testid="unlimited-approval">{t('unlimitedApproval')}</p>
          ) : (
            <p className="whitelist-ok">{t('limitedApproval')}</p>
          )}
          <div className="settings-row">
            <span className="settings-row-label">{t('asset')}</span>
            <span className="settings-row-value">{active.token}</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">{t('approvalSpender')}</span>
            <span className="settings-row-value transfer-addr">{active.spender}</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">{t('approvalAmount')}</span>
            <span className="settings-row-value transfer-addr">{unlimited ? 'MaxUint256' : active.amount}</span>
          </div>
          {active.txHash ? (
            <div className="settings-row">
              <span className="settings-row-label">{t('inspectTx')}</span>
              <span className="settings-row-value transfer-addr">{active.txHash}</span>
            </div>
          ) : null}
          <button
            className="lock-btn approval-revoke"
            type="button"
            data-testid="revoke-approval"
            onClick={() => revoke(active.id)}
          >
            撤销
          </button>
        </main>
      </div>
    )
  }

  return (
    <div className="subpage">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('tokenApprovals')}</h1>
      </header>
      <main className="sub-body settings-body">
        <p className="settings-hint">{t('tokenApprovalsLead')}</p>
        {revoked ? <p className="whitelist-ok">{revoked}</p> : null}
        {items.length === 0 ? (
          <p className="settings-hint">{t('noApprovals')}</p>
        ) : items.map(item => {
          const unlimited = isUnlimitedApproval(item.amount)
          return (
            <div
              key={item.id}
              className="approval-item"
              data-testid={unlimited ? 'approval-unlimited-row' : 'approval-limited-row'}
            >
              <button type="button" className="approval-item-main" onClick={() => setActiveId(item.id)}>
                <span className="approval-item-top">
                  <span className="settings-row-label">{item.token}</span>
                  {unlimited ? (
                    <span className="approval-badge" data-testid="unlimited-approval">{t('unlimitedApproval')}</span>
                  ) : (
                    <span className="whitelist-badge">{t('limitedApproval')}</span>
                  )}
                </span>
                <span className="address-book-addr">{item.spender}</span>
              </button>
              <button
                type="button"
                className="mnemonic-action approval-revoke-inline"
                data-testid="revoke-approval"
                onClick={() => revoke(item.id)}
              >
                撤销
              </button>
            </div>
          )
        })}
      </main>
    </div>
  )
}
