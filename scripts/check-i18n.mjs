import { readFileSync } from 'node:fs'

const enSrc = readFileSync(new URL('../src/lib/i18n/en.ts', import.meta.url), 'utf8')
const en = {}
for (const m of enSrc.matchAll(/^\s{2}([A-Za-z0-9]+):\s*'((?:\\'|[^'])*)'/gm)) {
  en[m[1]] = m[2].replace(/\\'/g, "'")
}

const src = readFileSync(new URL('../src/lib/i18n/packs.ts', import.meta.url), 'utf8')
const langs = ['ar', 'zh', 'nl', 'en', 'fil', 'fr', 'de', 'hi', 'id', 'ja', 'ko', 'ms', 'yo', 'pt', 'ru', 'es', 'th', 'tr', 'vi']
const packs = { en }
for (const lang of langs.filter(item => item !== 'en')) {
  const start = src.indexOf(`  ${lang}: {`)
  if (start < 0) throw new Error(`missing pack ${lang}`)
  const brace = src.indexOf('{', start)
  let depth = 0
  let end = brace
  for (let i = brace; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1
    if (src[i] === '}') {
      depth -= 1
      if (depth === 0) { end = i; break }
    }
  }
  packs[lang] = JSON.parse(src.slice(brace, end + 1))
}

const keys = Object.keys(en)
let failed = false
for (const lang of langs) {
  const pack = packs[lang]
  const missing = keys.filter(key => !pack[key] || !String(pack[key]).trim())
  const fallback = lang === 'en' ? [] : keys.filter(key => pack[key] === en[key])
  if (missing.length || fallback.length) {
    failed = true
    console.error(`${lang}: missing ${missing.length}, english fallback ${fallback.length}`)
    if (missing.length) console.error('  missing', missing.join(', '))
    if (fallback.length) console.error('  fallback', fallback.join(', '))
  } else {
    console.log(`${lang}: ${keys.length}/${keys.length}`)
  }
}

if (failed) {
  console.error('i18n incomplete')
  process.exit(1)
}
console.log(`19/19 languages, ${keys.length}/${keys.length} keys each`)
