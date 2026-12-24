import type { Lang } from './langs'
import type { MsgKey } from './en'
import { en } from './en'
import zh from './locales/zh'
import ar from './locales/ar'
import nl from './locales/nl'
import fil from './locales/fil'
import fr from './locales/fr'
import de from './locales/de'
import hi from './locales/hi'
import id from './locales/id'
import ja from './locales/ja'
import ko from './locales/ko'
import ms from './locales/ms'
import yo from './locales/yo'
import pt from './locales/pt'
import ru from './locales/ru'
import es from './locales/es'
import th from './locales/th'
import tr from './locales/tr'
import vi from './locales/vi'

export const packs: Record<Lang, Record<MsgKey, string>> = {
  en,
  zh,
  ar,
  nl,
  fil,
  fr,
  de,
  hi,
  id,
  ja,
  ko,
  ms,
  yo,
  pt,
  ru,
  es,
  th,
  tr,
  vi,
}
