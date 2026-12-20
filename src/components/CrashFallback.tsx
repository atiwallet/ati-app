import { useI18n } from './I18nProvider'

export default function CrashFallback() {
  const { t } = useI18n()
  return (
    <div className="gate-screen">
      <div className="gate-card">
        <h1 className="gate-title">{t('crashTitle')}</h1>
        <button className="lock-btn" type="button" onClick={() => location.reload()}>{t('reload')}</button>
      </div>
    </div>
  )
}

export function CrashProbe() {
  if (new URLSearchParams(location.search).get('test_crash') === '1') {
    throw new Error('test_crash')
  }
  return null
}
