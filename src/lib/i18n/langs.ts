export type Lang =
  | 'ar'
  | 'zh'
  | 'nl'
  | 'en'
  | 'fil'
  | 'fr'
  | 'de'
  | 'hi'
  | 'id'
  | 'ja'
  | 'ko'
  | 'ms'
  | 'yo'
  | 'pt'
  | 'ru'
  | 'es'
  | 'th'
  | 'tr'
  | 'vi'

export const LANGS: { id: Lang; english: string; native: string }[] = [
  { id: 'ar', english: 'Arabic', native: 'العربية' },
  { id: 'zh', english: 'Chinese', native: '中文' },
  { id: 'nl', english: 'Dutch', native: 'Nederlands' },
  { id: 'en', english: 'English', native: 'English' },
  { id: 'fil', english: 'Filipino', native: 'Filipino' },
  { id: 'fr', english: 'French', native: 'Français' },
  { id: 'de', english: 'German', native: 'Deutsch' },
  { id: 'hi', english: 'Hindi', native: 'हिन्दी' },
  { id: 'id', english: 'Indonesian', native: 'Bahasa Indonesia' },
  { id: 'ja', english: 'Japanese', native: '日本語' },
  { id: 'ko', english: 'Korean', native: '한국어' },
  { id: 'ms', english: 'Malay', native: 'Bahasa Melayu' },
  { id: 'yo', english: 'Nigerian', native: 'Yorùbá' },
  { id: 'pt', english: 'Portuguese', native: 'Português' },
  { id: 'ru', english: 'Russian', native: 'Русский' },
  { id: 'es', english: 'Spanish', native: 'Español' },
  { id: 'th', english: 'Thai', native: 'ไทย' },
  { id: 'tr', english: 'Turkish', native: 'Türkçe' },
  { id: 'vi', english: 'Vietnamese', native: 'Tiếng Việt' },
]

export function langLabel(item: { english: string; native: string }) {
  return item.english === item.native ? item.english : `${item.english} · ${item.native}`
}

export function isLang(value: string | null): value is Lang {
  return LANGS.some(item => item.id === value)
}
