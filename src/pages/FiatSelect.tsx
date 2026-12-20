import { useMemo, useState } from 'react'
import { FIATS, loadFiat, saveFiat, type Fiat } from '../lib/fiat'
import PullRefresh from '../components/PullRefresh'
import HeaderLogo from '../components/HeaderLogo'
import { useI18n } from '../components/I18nProvider'

type Props = {
  onBack: () => void
  onSelect?: (fiat: Fiat) => void
}

export default function FiatSelect({ onBack, onSelect }: Props) {
  const { t } = useI18n()
  const [q, setQ] = useState('')
  const [current, setCurrent] = useState(() => loadFiat().code)

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return FIATS
    return FIATS.filter(f =>
      f.code.toLowerCase().includes(needle)
      || f.name.toLowerCase().includes(needle)
      || f.symbol.toLowerCase().includes(needle),
    )
  }, [q])

  return (
    <div className="subpage fiat-select">
      <header className="sub-top">
        <HeaderLogo />
        <button type="button" className="sub-back" onClick={onBack} aria-label={t('back')}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="sub-title">{t('quoteFiat')}</h1>
      </header>

      <PullRefresh top={56} onRefresh={() => setCurrent(loadFiat().code)} />
      <main className="sub-body fiat-select-body">
        <div className="fiat-search-wrap">
          <input
            className="fiat-search"
            type="search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={t('quoteFiat')}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>

        <ul className="fiat-list" role="listbox" aria-label={t('quoteFiat')}>
          {filtered.map(f => {
            const selected = f.code === current
            return (
              <li key={f.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`fiat-row${selected ? ' is-selected' : ''}`}
                  onClick={() => {
                    saveFiat(f.code)
                    setCurrent(f.code)
                    onSelect?.(f)
                    onBack()
                  }}
                >
                  <span className="fiat-row-main">
                    <span className="fiat-row-symbol">{f.symbol}</span>
                    <span className="fiat-row-code">{f.code}</span>
                    <span className="fiat-row-name">{f.name}</span>
                  </span>
                  {selected ? (
                    <span className="fiat-check" aria-hidden>
                      <svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                        <path d="M5 12.5l5 5 9-11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
        {filtered.length === 0 ? (
          <p className="fiat-empty">{t('quoteFiat')}</p>
        ) : null}
      </main>
    </div>
  )
}
