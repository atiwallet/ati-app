import { useState } from 'react'
import { LANGS, langLabel } from '../lib/i18n'
import { useI18n } from './I18nProvider'

export default function LanguagePicker({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const current = LANGS.find(item => item.id === lang) ?? LANGS[3]

  return (
    <div className={`lang-picker${compact ? ' is-compact' : ''}`}>
      <button
        type="button"
        className="lang-picker-btn"
        aria-label={t('language')}
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      >
        {current.english}
      </button>
      {open ? (
        <div className="lang-picker-menu" role="listbox" aria-label={t('language')}>
          {LANGS.map(item => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={item.id === lang}
              className={`lang-picker-option${item.id === lang ? ' is-on' : ''}`}
              onClick={() => {
                setLang(item.id)
                setOpen(false)
              }}
            >
              {langLabel(item)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
