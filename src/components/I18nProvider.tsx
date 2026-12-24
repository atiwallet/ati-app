import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { applyLang, ensureLangPack, loadLang, saveLang, translate, type Lang, type MsgKey } from '../lib/i18n'

type I18nValue = {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: MsgKey, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const initial = loadLang()
    applyLang(initial)
    return initial
  })
  const [packTick, setPackTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    void ensureLangPack(lang).then(() => {
      if (!cancelled) setPackTick(tick => tick + 1)
    })
    return () => {
      cancelled = true
    }
  }, [lang])

  const value = useMemo<I18nValue>(() => ({
    lang,
    setLang: next => {
      saveLang(next)
      applyLang(next)
      void ensureLangPack(next).then(() => setLangState(next))
    },
    t: (key, vars) => {
      void packTick
      return translate(lang, key, vars)
    },
  }), [lang, packTick])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('I18nProvider missing')
  return ctx
}
