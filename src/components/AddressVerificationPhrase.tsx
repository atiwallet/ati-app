import { useMemo } from 'react'
import { addressVerificationWords } from '../lib/addressVerifyPhrase'
import { useI18n } from './I18nProvider'

type Props = {
  address: string
  mismatch?: boolean
  testId?: string
  showHint?: boolean
  className?: string
}

export default function AddressVerificationPhrase({
  address,
  mismatch,
  testId = 'address-verify-phrase',
  showHint = true,
  className,
}: Props) {
  const { t } = useI18n()
  const words = useMemo(() => addressVerificationWords(address), [address])

  if (!words) return null

  return (
    <div className={`address-verify-block${className ? ` ${className}` : ''}`} data-testid={testId}>
      <p className="address-verify-words" data-testid={`${testId}-words`}>
        {words.join(' · ')}
      </p>
      {showHint ? <p className="address-verify-hint">{t('addressVerifyHint')}</p> : null}
      {mismatch ? (
        <p className="address-verify-mismatch" role="alert" data-testid="address-verify-mismatch">
          {t('addressVerifyMismatch')}
        </p>
      ) : null}
    </div>
  )
}