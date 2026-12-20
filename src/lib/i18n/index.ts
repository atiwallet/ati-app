import { packs } from './packs'
import { isLang, type Lang } from './langs'
import type { MsgKey } from './en'

export type { Lang, MsgKey }
export { LANGS, langLabel, isLang } from './langs'

const LANG_KEY = 'ui:lang'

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

export function translate(lang: Lang, key: MsgKey, vars?: Record<string, string | number>) {
  const table = packs[lang] ?? packs.en
  let text = table[key] || packs.en[key] || key
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value))
    }
  }
  return text
}
