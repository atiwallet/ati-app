type Props = {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  error?: boolean
  length?: number
}

import { useI18n } from './I18nProvider'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

export default function PinPad({ value, onChange, disabled, error, length = 4 }: Props) {
  const { t } = useI18n()
  const digits = Math.max(1, length)
  const press = (digit: string) => {
    if (disabled || value.length >= digits) return
    onChange((value + digit).slice(0, digits))
  }

  const backspace = () => {
    if (disabled || !value) return
    onChange(value.slice(0, -1))
  }

  return (
    <div className={`pin-pad${error ? ' is-err' : ''}${digits === 6 ? ' is-eight' : ''}`}>
      <div className="pin-slots" aria-hidden>
        {Array.from({ length: digits }, (_, index) => (
          <span
            key={index}
            className={`pin-slot${value.length === index ? ' is-active' : ''}${value.length > index ? ' is-filled' : ''}`}
          >
            {value.length > index ? '•' : ''}
          </span>
        ))}
      </div>
      <div className="pin-keys" role="group" aria-label={t('keypad')}>
        {KEYS.map(key => (
          <button
            key={key}
            type="button"
            className="pin-key"
            disabled={disabled}
            onClick={() => press(key)}
          >
            {key}
          </button>
        ))}
        <span className="pin-key is-spacer" aria-hidden>·</span>
        <button type="button" className="pin-key" disabled={disabled} onClick={() => press('0')}>
          0
        </button>
        <button
          type="button"
          className="pin-key pin-key-del"
          disabled={disabled}
          onClick={backspace}
          aria-label={t('delete')}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M9 6h11v12H9L4 12l5-6z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M12 10l4 4M16 10l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
