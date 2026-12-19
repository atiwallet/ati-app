import { useEffect, useRef } from 'react'

type Props = {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  autoFocus?: boolean
  error?: boolean
}

export default function PinPad({ value, onChange, disabled, autoFocus = true, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  const empty = value.length === 0
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus, empty])

  return (
    <div
      className={`pin-pad${error ? ' is-err' : ''}`}
      onClick={() => inputRef.current?.focus()}
    >
      <div className="pin-slots" aria-hidden>
        {[0, 1, 2, 3].map(index => (
          <span
            key={index}
            className={`pin-slot${value.length === index ? ' is-active' : ''}${value.length > index ? ' is-filled' : ''}`}
          >
            {value.length > index ? '•' : ''}
          </span>
        ))}
      </div>
      <input
        ref={inputRef}
        className="pin-input"
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={4}
        autoComplete="one-time-code"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        disabled={disabled}
        value={value}
        aria-label="4 位密码"
        onChange={event => onChange(event.target.value.replace(/\D/g, '').slice(0, 4))}
      />
    </div>
  )
}
