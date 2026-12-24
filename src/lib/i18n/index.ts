import { en, type MsgKey } from './en'
import { type LocalePack } from './packs'
import { isLang, type Lang } from './langs'

export type { Lang, MsgKey }
export { LANGS, langLabel, isLang } from './langs'

const LANG_KEY = 'ui:lang'

const loaded: Partial<Record<Lang, LocalePack>> = { en }

const loaders: Record<Exclude<Lang, 'en'>, () => Promise<{ default: LocalePack }>> = {
  ar: () => import('./locales/ar'),
  zh: () => import('./locales/zh'),
  nl: () => import('./locales/nl'),
  fil: () => import('./locales/fil'),
  fr: () => import('./locales/fr'),
  de: () => import('./locales/de'),
  hi: () => import('./locales/hi'),
  id: () => import('./locales/id'),
  ja: () => import('./locales/ja'),
  ko: () => import('./locales/ko'),
  ms: () => import('./locales/ms'),
  yo: () => import('./locales/yo'),
  pt: () => import('./locales/pt'),
  ru: () => import('./locales/ru'),
  es: () => import('./locales/es'),
  th: () => import('./locales/th'),
  tr: () => import('./locales/tr'),
  vi: () => import('./locales/vi'),
}

export function loadLang(): Lang {
  const stored = localStorage.getItem(LANG_KEY)
  return isLang(stored) ? stored : 'en'
}

export function saveLang(lang: Lang) {
  localStorage.setItem(LANG_KEY, lang)
}

export function applyLang(lang: Lang) {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

export async function ensureLangPack(lang: Lang) {
  if (lang === 'en' || loaded[lang]) return
  const mod = await loaders[lang]()
  loaded[lang] = mod.default
}

export function translate(lang: Lang, key: MsgKey, vars?: Record<string, string | number>) {
  const table = loaded[lang] ?? en
  let text = table[key] ?? en[key] ?? key
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value))
    }
  }
  return text
}
