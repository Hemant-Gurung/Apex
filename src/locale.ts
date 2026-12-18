// Language and translations. The language comes from the first URL segment (/en/, /nl/, /fr/, /de/)
// and is fixed for the life of the page: the language switcher does a full page load.
//
// Two kinds of files, both plain JSON so a translation service can manage them:
//   src/i18n/<lang>.json          interface text, keyed by the English sentence (or a short key)
//   src/content/i18n/<lang>.json  translated copy laid over site.json and products.json
// A missing entry falls back to English, so a half-finished language never shows a blank.

// '' at a domain root, '/Apex' when built with --base=/Apex/ for GitHub Pages.
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

const dicts = import.meta.glob<Record<string, string>>('./i18n/*.json', { eager: true, import: 'default' })
const en = dicts['./i18n/en.json']
export const locales = Object.keys(dicts)
  .map((p) => p.slice('./i18n/'.length, -'.json'.length))
  .sort((a, b) => Number(b === 'en') - Number(a === 'en') || a.localeCompare(b))

const segment = location.pathname.slice(BASE.length).split('/')[1]
export const locale = locales.includes(segment) ? segment : 'en'
document.documentElement.lang = locale

/** Translate interface text. `vars` fills {placeholders}: t('Add {qty} {unit} to quote', { qty, unit }). */
export function t(key: string, vars?: Record<string, string | number>) {
  const s = dicts[`./i18n/${locale}.json`]?.[key] ?? en[key] ?? key
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => String(vars[k] ?? m)) : s
}

type Overrides = { site?: unknown; products?: Record<string, unknown> }
const content = import.meta.glob<Overrides>('./content/i18n/*.json', { eager: true, import: 'default' })
export const overrides: Overrides = content[`./content/i18n/${locale}.json`] ?? {}

/** Lay a translation over the English original, keeping anything the translation leaves out. */
export function merge<T>(a: T, b: unknown): T {
  if (b == null) return a
  if (Array.isArray(a)) return a.map((x, i) => merge(x, (b as unknown[])[i])) as T
  if (a && typeof a === 'object')
    return Object.fromEntries(Object.entries(a).map(([k, v]) => [k, merge(v, (b as Record<string, unknown>)[k])])) as T
  return b as T
}
