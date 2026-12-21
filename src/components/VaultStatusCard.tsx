import { useI18n } from './I18nProvider'
import { readVaultStatus, type VaultStatusId } from '../lib/vaultStatus'
import { shardBackupCount } from '../lib/vaultShards'

const LABEL_KEY = {
  password: 'statusPassword',
  face: 'statusFace',
  shards: 'statusShards',
  whitelist: 'statusWhitelist',
} as const

export default function VaultStatusCard({ onJump }: { onJump: (id: VaultStatusId) => void }) {
  const { t } = useI18n()
  const rows = readVaultStatus()
  const shards = shardBackupCount()

  return (
    <section className="vault-status" aria-label={t('vaultStatus')}>
      {rows.map(row => {
        const label = t(LABEL_KEY[row.id])
        const detail = row.id === 'shards' ? t('shardsBacked', { n: shards }) : ''
        const hint = row.id === 'shards' && shards < 2 ? t('shardOffsiteHint') : ''
        const body = (
          <>
            <span className={`vault-status-dot${row.complete ? ' is-on' : ''}`} aria-hidden />
            <span className="vault-status-copy">
              <span className="vault-status-label">{label}</span>
              {detail ? <span className="vault-status-detail">{detail}</span> : null}
              {hint ? <span className="vault-status-hint">{hint}</span> : null}
            </span>
            {row.complete ? null : <span className="vault-status-todo">{t('incomplete')}</span>}
          </>
        )
        if (row.complete) {
          return (
            <div className="vault-status-row" key={row.id} data-status={row.id} data-complete="1">
              {body}
            </div>
          )
        }
        return (
          <button
            type="button"
            className="vault-status-row is-todo"
            key={row.id}
            data-status={row.id}
            data-complete="0"
            onClick={() => onJump(row.id)}
          >
            {body}
          </button>
        )
      })}
    </section>
  )
}
