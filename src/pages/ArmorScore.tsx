import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'
import { VaultLockIcon } from '../components/VaultChrome'
import {
  ARMOR_SCORE_CAP,
  armorGroup,
  armorRows,
  armorScore,
  type ArmorItemId,
} from '../lib/armorScore'

type Props = {
  onBack: () => void
  onOpenVault: () => void
  onJump: (id: ArmorItemId) => void
}

function ScoreRing({ score }: { score: number }) {
  const { t } = useI18n()
  const size = 220
  const stroke = 12
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const ratio = Math.max(0, Math.min(1, score / ARMOR_SCORE_CAP))
  const offset = circumference * (1 - ratio)

  return (
    <div className="armor-ring" data-testid="armor-score" data-score={score}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle
          className="armor-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className="armor-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="armor-ring-copy">
        <strong>{score}</strong>
        <span>{t('armorScoreCap', { cap: ARMOR_SCORE_CAP })}</span>
      </div>
    </div>
  )
}

export default function ArmorScore({ onBack, onOpenVault, onJump }: Props) {
  const { t } = useI18n()
  const rows = armorRows()
  const score = armorScore(rows)
  const groups = [
    { id: 'available' as const, title: t('armorAvailable') },
    { id: 'enabled' as const, title: t('armorEnabled') },
  ]

  return (
    <div className="subpage armor-page">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('armorTitle')}</h1>
      </header>
      <main className="sub-body armor-body">
        <button
          type="button"
          className="armor-vault-entry"
          data-testid="armor-vault-entry"
          onClick={onOpenVault}
        >
          <VaultLockIcon size={18} />
          <span>{t('armorVault')}</span>
        </button>

        <ScoreRing score={score} />

        {groups.map(group => (
          <section key={group.id} className="armor-group" data-testid={`armor-group-${group.id}`}>
            <h2 className="armor-group-title">{group.title}</h2>
            {armorGroup(group.id, rows).map(row => {
              const label = t(row.labelKey)
              const content = (
                <>
                  <span className="armor-row-label">{label}</span>
                  <span className="armor-row-meta">
                    <span className="armor-row-points">+{row.points}</span>
                    <span className={`armor-row-state${row.done ? ' is-done' : ''}`}>
                      {row.done ? t('armorDone') : t('armorTodo')}
                    </span>
                  </span>
                </>
              )
              if (row.done) {
                return (
                  <div key={row.id} className="armor-row is-done" data-testid={`armor-item-${row.id}`}>
                    {content}
                  </div>
                )
              }
              return (
                <button
                  key={row.id}
                  type="button"
                  className="armor-row"
                  data-testid={`armor-item-${row.id}`}
                  onClick={() => onJump(row.id)}
                >
                  {content}
                </button>
              )
            })}
          </section>
        ))}
      </main>
    </div>
  )
}
