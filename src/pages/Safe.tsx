import { useMemo, useState } from 'react'
import { Sheet, SheetOption } from '../components/Sheet'
import { Caret, Quantum, Transfer } from '../components/Icons'
import {
  applyQuantum,
  loadQuantum,
  saveQuantum,
  type QuantumTheme,
} from '../lib/ui'
import VaultBackup from './VaultBackup'
import VaultMnemonicImport from './VaultMnemonicImport'
import VaultPrivateKey from './VaultPrivateKey'
import { useI18n } from '../components/I18nProvider'
import { en } from '../lib/i18n/en'
import { VaultPage } from '../components/VaultChrome'
import VaultStatusCard from '../components/VaultStatusCard'
import type { VaultStatusId } from '../lib/vaultStatus'
import { appendVaultLog, clearVaultLog, formatVaultLogTime, readVaultLog } from '../lib/vaultLog'
import { requestFaceId } from '../lib/faceId'
import { isVaultFaceDone, markVaultFaceDone } from '../lib/vaultFace'
import { loadShardFlags, markShardBacked, shardBackupCount } from '../lib/vaultShards'
import ShardPriceCard from '../components/ShardPriceCard'
import { shardFlowUnlocked } from '../lib/ui'
import { addWhitelistAddress, loadWhitelist } from '../lib/vaultWhitelist'
import { whitelistLimitReached } from '../lib/subscription'
import {
  bindChannel,
  loadBoundChannels,
  unbindChannel,
  VAULT_CHANNEL_IDS,
  type VaultChannelId,
} from '../lib/vaultChannels'

type Panel = 'wallet' | 'settings' | 'backup' | 'import-mnemonic' | 'private-key' | 'face' | 'shards' | 'whitelist'

type Props = {
  onBack: () => void
  onOpenDrawer: () => void
  onReceive: () => void
  onTransfer: () => void
  onChecks: () => void
  onSubscribe: () => void
  startPanel?: Panel
}

function Eye({ open }: { open: boolean }) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      {open ? (
        <>
          <path
            d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <path d="M3 4.5l17 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M9.2 9.4A3.2 3.2 0 0 0 12 15.2c.7 0 1.3-.2 1.9-.6M6.2 7.1C4 8.7 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.8 0 3.4-.5 4.7-1.2M14.2 9.1A3.2 3.2 0 0 1 17 12c0 .3 0 .5-.1.8M12 5.5c5.2 0 8.3 4.3 9.1 5.6-.3.5-1 1.5-2.1 2.7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  )
}

function TokenT() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 9.25h8M12 9.25v6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function CaretDown() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M8 10l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SwapArrows() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 7h11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M15 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 17H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 14l-3 3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ReceiveArrow() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 7l10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 17h8v-8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SendArrow() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M7 17L17 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 7h8v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function MenuBars() {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function noteSettings() {
  appendVaultLog('settings')
}

export default function Safe({ onBack, onOpenDrawer, onReceive, onTransfer, onChecks, onSubscribe, startPanel }: Props) {
  const { t, lang } = useI18n()
  const [showBal, setShowBal] = useState(true)
  const [sendOpen, setSendOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [panel, setPanel] = useState<Panel>(startPanel ?? 'wallet')
  const [quantum, setQuantum] = useState<QuantumTheme>(() => loadQuantum())
  const [faceDone, setFaceDone] = useState(() => isVaultFaceDone())
  const [faceBusy, setFaceBusy] = useState(false)
  const [shardFlags, setShardFlags] = useState(() => loadShardFlags())
  const [shardOpen, setShardOpen] = useState(() => shardFlowUnlocked())
  const [whitelist, setWhitelist] = useState(() => loadWhitelist())
  const [whitelistDraft, setWhitelistDraft] = useState('')
  const [channels, setChannels] = useState(() => loadBoundChannels())
  const [logRows, setLogRows] = useState(() => readVaultLog())
  const shards = shardBackupCount(shardFlags)
  const locale = lang === 'zh' ? 'zh-CN' : lang

  const jump = (id: VaultStatusId) => {
    if (id === 'password') setPanel('backup')
    if (id === 'face') setPanel('face')
    if (id === 'shards') setPanel('shards')
    if (id === 'whitelist') setPanel('whitelist')
  }

  const channelLabel = useMemo(() => ({
    email: t('channelEmail'),
    device: t('channelDevice'),
  }), [t])

  if (panel === 'backup') {
    return (
      <VaultBackup
        kind="safe"
        onBack={() => setPanel('settings')}
      />
    )
  }

  if (panel === 'import-mnemonic') {
    return (
      <VaultMnemonicImport
        onBack={() => setPanel('settings')}
      />
    )
  }

  if (panel === 'private-key') {
    return (
      <VaultPrivateKey
        onBack={() => setPanel('settings')}
      />
    )
  }

  if (panel === 'face') {
    return (
      <VaultPage title={t('faceSetup')} onBack={() => (startPanel === 'face' ? onBack() : setPanel('settings'))} backLabel={t('back')}>
        <main className="sub-body vault-settings-body">
          <p className="safe-sub">{t('faceSetupLead')}</p>
          {faceDone ? <p className="vault-copy-line">{t('faceReady')}</p> : null}
          <button
            type="button"
            className="lock-btn"
            disabled={faceBusy}
            onClick={() => {
              setFaceBusy(true)
              void requestFaceId().then(result => {
                if (result === 'ok' || result === 'unavailable') {
                  markVaultFaceDone()
                  setFaceDone(true)
                  noteSettings()
                  setLogRows(readVaultLog())
                }
                setFaceBusy(false)
              })
            }}
          >
            {faceDone ? t('faceReady') : t('ceremonyStepFace')}
          </button>
        </main>
      </VaultPage>
    )
  }

  if (panel === 'shards') {
    return (
      <VaultPage title={t('shardBackup')} onBack={() => (startPanel === 'shards' ? onBack() : setPanel('settings'))} backLabel={t('back')}>
        <main className="sub-body vault-settings-body">
          {!shardOpen ? <ShardPriceCard onUnlocked={() => setShardOpen(true)} /> : (
          <>
          <p className="safe-sub">{t('shardBackupLead')}</p>
          <p className="vault-copy-line">{t('shardsBacked', { n: shards })}</p>
          {shards < 2 ? <p className="vault-status-hint">{t('shardOffsiteHint')}</p> : null}
          {([0, 1, 2] as const).map(index => (
            <button
              key={index}
              type="button"
              className="settings-row"
              onClick={() => {
                if (shardFlags[index]) return
                const next = markShardBacked(index)
                setShardFlags([...next] as typeof shardFlags)
                noteSettings()
                setLogRows(readVaultLog())
              }}
            >
              <span className="settings-row-label">{t('shardN', { n: index + 1 })}</span>
              <span className="settings-row-value">{shardFlags[index] ? t('done') : t('markBacked')}</span>
            </button>
          ))}
          </>
          )}
        </main>
      </VaultPage>
    )
  }

  if (panel === 'whitelist') {
    return (
      <VaultPage title={t('whitelist')} onBack={() => (startPanel === 'whitelist' ? onBack() : setPanel('settings'))} backLabel={t('back')}>
        <main className="sub-body vault-settings-body">
          <p className="safe-sub">{t('whitelistLead')}</p>
          <input
            className="lock-input"
            value={whitelistDraft}
            onChange={e => setWhitelistDraft(e.target.value)}
            placeholder={t('whitelistPlaceholder')}
          />
          <button
            type="button"
            className="lock-btn"
            data-testid="vault-whitelist-add"
            disabled={!whitelistLimitReached(whitelist.length) && !whitelistDraft.trim()}
            onClick={() => {
              if (whitelistLimitReached(whitelist.length)) {
                onSubscribe()
                return
              }
              setWhitelist(addWhitelistAddress(whitelistDraft))
              setWhitelistDraft('')
              noteSettings()
              setLogRows(readVaultLog())
            }}
          >
            {whitelistLimitReached(whitelist.length) ? t('subscribeUnlock') : t('whitelistAdd')}
          </button>
          {whitelist.length === 0 ? <p className="safe-sub">{t('whitelistEmpty')}</p> : null}
          {whitelist.map(addr => (
            <div className="settings-row" key={addr}>
              <span className="settings-row-label vault-mono">{addr}</span>
            </div>
          ))}
        </main>
      </VaultPage>
    )
  }

  if (panel === 'settings') {
    return (
      <VaultPage title={t('vaultSettings')} onBack={() => (startPanel === 'settings' ? onBack() : setPanel('wallet'))} backLabel={t('back')} className="qw-settings">
        <main className="sub-body settings-body vault-settings-body">
          <VaultStatusCard onJump={jump} />
          <div className="settings-row">
            <span className="settings-row-label">{t('quantumTheme')}</span>
            <div className="quantum-swatches" role="group" aria-label={t('quantumTheme')}>
              {(['green', 'silver'] as const).map(q => (
                <button
                  key={q}
                  type="button"
                  className={`quantum-swatch quantum-swatch-${q}${quantum === q ? ' is-on' : ''}`}
                  aria-label={q === 'green' ? t('green') : t('silver')}
                  aria-pressed={quantum === q}
                  onClick={() => {
                    setQuantum(q)
                    saveQuantum(q)
                    applyQuantum(q)
                    noteSettings()
                    setLogRows(readVaultLog())
                  }}
                />
              ))}
            </div>
          </div>
          <button type="button" className="settings-row" onClick={() => setPanel('backup')}>
            <span className="settings-row-label">{t('vaultBackup')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPanel('import-mnemonic')}>
            <span className="settings-row-label">{t('useExistingMnemonic')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPanel('private-key')}>
            <span className="settings-row-label">{t('exportVaultPrivateKey')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPanel('face')}>
            <span className="settings-row-label">{t('faceSetup')}</span>
            <Caret size={14} />
          </button>
          <button type="button" className="settings-row" onClick={() => setPanel('shards')}>
            <span className="settings-row-label">{t('shardBackup')}</span>
            <span className="settings-row-value">{t('shardsBacked', { n: shards })}</span>
          </button>
          <button type="button" className="settings-row" onClick={() => setPanel('whitelist')}>
            <span className="settings-row-label">{t('whitelist')}</span>
            <Caret size={14} />
          </button>

          <p className="settings-group-title vault-settings-group">{t('notifyChannels')}</p>
          <p className="settings-hint">{t('notifyChannelsLead')}</p>
          {VAULT_CHANNEL_IDS.map(id => {
            const on = channels.includes(id)
            return (
              <button
                key={id}
                type="button"
                className="settings-row"
                onClick={() => {
                  const next = on ? unbindChannel(id) : bindChannel(id as VaultChannelId)
                  setChannels(next)
                  noteSettings()
                  setLogRows(readVaultLog())
                }}
              >
                <span className="settings-row-label">{channelLabel[id]}</span>
                <span className="settings-row-value">{on ? t('done') : t('bindChannel')}</span>
              </button>
            )
          })}

          <div className="vault-log" data-vault-log="1">
            <div className="vault-log-head">
              <h2 className="vault-log-title">{t('securityLog')}</h2>
              <button
                type="button"
                className="vault-log-clear"
                onClick={() => {
                  clearVaultLog()
                  setLogRows([])
                }}
              >
                {t('clearLog')}
              </button>
            </div>
            {logRows.length === 0 ? <p className="safe-sub">{t('logEmpty')}</p> : null}
            <ul className="vault-log-list">
              {logRows.map((row, index) => (
                <li key={`${row.at}-${row.kind}-${index}`}>
                  <span>{formatVaultLogTime(row.at, locale)}</span>
                  <span>
                    {row.kind === 'enter' ? t('logEnter') : row.kind === 'transfer' ? t('logTransfer') : t('logSettings')}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <ul className="vault-copy-list">
            <li>{t('copyLocalKey')}</li>
            <li>{t('copyEncryptedBackup')}</li>
            <li>{t('copyIndependentSeed')}</li>
            <li>{t('copyRevocable')}</li>
          </ul>
        </main>
      </VaultPage>
    )
  }

  return (
    <div className="qw">
      <div className="qw-beam" aria-hidden />
      <header className="qw-top">
        <div className="qw-brand">ATI</div>
        <div className="qw-top-actions">
          <button type="button" className="qw-menu" onClick={onOpenDrawer} aria-label={t('openMenu')}>
            <MenuBars />
          </button>
          <button type="button" className="qw-vault-menu" onClick={() => setMenuOpen(true)} aria-label={t('vaultMenu')}>
            {t('vaultMenu')}
          </button>
        </div>
      </header>

      <main className="qw-main">
        <div className="qw-center">
          <button type="button" className="qw-label" onClick={() => setShowBal(v => !v)}>
            <span>{en.vaultTitle}</span>
            <Eye open={showBal} />
          </button>
          <div className="qw-amount">{showBal ? '0.00' : '••••'}</div>
          <button type="button" className="qw-pill">
            <TokenT />
            <span>USDT</span>
            <CaretDown />
          </button>
          <button type="button" className="qw-tx">
            <SwapArrows />
            <span>Transactions</span>
            <span className="qw-tx-caret" aria-hidden>›</span>
          </button>
        </div>
      </main>

      <div className="qw-dock">
        <button type="button" className="qw-dock-btn" onClick={onReceive}>
          <span>{t('receive')}</span>
          <ReceiveArrow />
        </button>
        <span className="qw-dock-split" aria-hidden />
        <button type="button" className="qw-dock-btn qw-dock-send" onClick={() => setSendOpen(true)}>
          <span>{t('send')}</span>
          <SendArrow />
        </button>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} label={t('vaultMenu')}>
        <div className="sheet-title">{en.vaultTitle}</div>
        <div className="sheet-options">
          <SheetOption
            icon={<Quantum size={24} stroke="var(--gold)" />}
            title={t('vaultSettings')}
            desc={t('vaultSettingsDesc')}
            onClick={() => {
              setMenuOpen(false)
              setLogRows(readVaultLog())
              setPanel('settings')
            }}
          />
          <SheetOption
            icon={<Transfer size={24} stroke="var(--gold)" />}
            title={t('exitTunnel')}
            desc={t('exitTunnelDesc')}
            onClick={() => {
              setMenuOpen(false)
              onBack()
            }}
          />
        </div>
      </Sheet>

      <Sheet open={sendOpen} onClose={() => setSendOpen(false)} label={t('send')}>
        <div className="sheet-title">{t('send')}</div>
        <div className="sheet-options">
          <SheetOption
            icon={<Transfer size={24} stroke="var(--gold)" />}
            title={t('normalTransfer')}
            desc={t('normalTransferDesc')}
            onClick={() => {
              setSendOpen(false)
              onTransfer()
            }}
          />
          <SheetOption
            icon={<Quantum size={24} stroke="var(--gold)" />}
            title={t('quantumCheck')}
            desc={t('quantumCheckDesc')}
            onClick={() => {
              setSendOpen(false)
              onChecks()
            }}
          />
        </div>
      </Sheet>
    </div>
  )
}
