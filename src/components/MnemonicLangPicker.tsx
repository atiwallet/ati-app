import { MNEMONIC_LANGS, type MnemonicLang } from '../lib/mnemonic'
import { langLabel } from '../lib/i18n'
import { useI18n } from './I18nProvider'

type Props = {
  value: MnemonicLang
  onChange: (lang: MnemonicLang) => void
}

export default function MnemonicLangPicker({ value, onChange }: Props) {
  const { t } = useI18n()
  return (
    <label className="mnemonic-lang">
      <span>{t('mnemonicLang')}</span>
      <select
        className="settings-select"
        value={value}
        aria-label={t('mnemonicLang')}
        onChange={e => onChange(e.target.value as MnemonicLang)}
      >
        {MNEMONIC_LANGS.map(item => (
          <option key={item.id} value={item.id}>
            {langLabel(item)}
          </option>
        ))}
      </select>
    </label>
  )
}
