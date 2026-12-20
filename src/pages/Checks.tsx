import { useEffect, useState } from 'react'
import { EXPIRY_MS, formatRemain } from '../lib/check'
import { loadIssuedChecks, type IssuedCheck } from '../lib/issuedChecks'
import { loadPro } from '../lib/ui'
import CreateCheck from './CreateCheck'
import Subscribe from './Subscribe'
import PullRefresh from '../components/PullRefresh'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'

type Props = { onBack: () => void }
type Page = 'list' | 'create' | 'subscribe'

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [active])
  return now
}

export default function Checks({ onBack }: Props) {
  const { t } = useI18n()
  const [page, setPage] = useState<Page>('list')
  const [rows, setRows] = useState<IssuedCheck[]>(() => loadIssuedChecks())
  const [subscribed, setSubscribed] = useState(() => loadPro())
  const now = useNow(page === 'list' && rows.length > 0)

  if (page === 'create') {
    return <CreateCheck onBack={() => {
      setRows(loadIssuedChecks())
      setPage('list')
    }} />
  }

  if (page === 'subscribe') {
    return <Subscribe onBack={() => {
      setSubscribed(loadPro())
      setPage('list')
    }} />
  }

  const visible = subscribed ? rows : rows.slice(0, 3)
  const archived = !subscribed && rows.length > 3

  return (
    <div className="subpage check-list">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('quantumCheck')}</h1>
      </header>
      <PullRefresh
        top={56}
        onRefresh={() => {
          setRows(loadIssuedChecks())
          setSubscribed(loadPro())
        }}
      />
      <main className="sub-body">
        {rows.length === 0 ? (
          <p className="sub-placeholder">{t('noChecks')}</p>
        ) : (
          <>
            <h2 className="check-mine-title">{t('myChecks')}</h2>
            <ul className="check-mine">
              {visible.map(row => {
                const remain = row.issuedAt + EXPIRY_MS[row.expiry] - now
                return (
                  <li className="check-mine-row" key={row.id}>
                    <div className="check-mine-top">
                      <span className="check-mine-amt">{row.amount} {row.asset}</span>
                      <span className="check-mine-status">{t('issued')}</span>
                    </div>
                    <div className="check-mine-time">{t('remaining', { time: formatRemain(remain).includes('d ') ? t('remainDays', { days: formatRemain(remain).split('d ')[0], clock: formatRemain(remain).split('d ')[1] }) : formatRemain(remain) })}</div>
                  </li>
                )
              })}
            </ul>
            {archived ? (
              <p className="check-archive">
                {t('archivedHistory')} · <button type="button" className="check-archive-link" onClick={() => setPage('subscribe')}>{t('openPro')}</button> {t('viewAll')}
              </p>
            ) : null}
          </>
        )}
      </main>
      <div className="check-list-bar">
        <button type="button" className="check-next" onClick={() => setPage('create')}>
          {t('newCheck')}
        </button>
      </div>
    </div>
  )
}
