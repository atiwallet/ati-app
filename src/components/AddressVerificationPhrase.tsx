import { useMemo } from 'react'
import { addressVerificationWords } from '../lib/addressVerifyPhrase'
import { useI18n } from './I18nProvider'

type Props = {
  address: string
  mismatch?: boolean
  testId?: string
}

export default function AddressVerificationPhrase({ address, mismatch, testId = 'address-verify-phrase' }: Props) {
  const { t } = useI18n()
  const words = useMemo(() => addressVerificationWords(address), [address])

  if (!words) return null

  return (
    <div className="address-verify-block" data-testid={testId}>
      <p className="address-verify-words" data-testid={`${testId}-words`}>
        {words.join(' · ')}
      </p>
      <p className="address-verify-hint">{t('addressVerifyHint')}</p>
      {mismatch ? (
        <p className="address-verify-mismatch" role="alert" data-testid="address-verify-mismatch">
          {t('addressVerifyMismatch')}
        </p>
      ) : null}
    </div>
  )
}