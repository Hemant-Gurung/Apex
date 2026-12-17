import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { skus, type Sku } from './content/products'
import { company, countries, divisions } from './content/site'
import { Catalog, Compliance, Home, Privacy, Product, Sourcing } from './pages'
import { CoaPreview, ContactForm, RfqForm } from './rfq'
import { AppCtx, BASE, Banner, Dialog, Link, locales, translate, type RfqItem } from './shared'

// Content editor: development only, so it is not in the production bundle.
// WhatsApp number: VITE_WHATSAPP in .env, else company.whatsapp in site.json. Empty hides the links.
const waNumber: string = import.meta.env.VITE_WHATSAPP || company.whatsapp
const wa = waNumber.replace(/\D/g, '')
const Admin = import.meta.env.DEV ? lazy(() => import('./admin')) : null

const subscribe = (cb: () => void) => {
  addEventListener('popstate', cb)
  return () => removeEventListener('popstate', cb)
}
const storedCountry = () => {
  try {
    return localStorage.getItem('apx-country')
  } catch {
    return null
  }
}

export default function App() {
  const path = useSyncExternalStore(subscribe, () => location.pathname.slice(BASE.length) || '/')
  const [loc, ...route] = path.split('/').filter(Boolean)
  const localeOk = locales.includes(loc)
  const locale = localeOk ? loc : 'en'

  useEffect(() => {
    if (localeOk) return
    history.replaceState(null, '', `${BASE}/en${path === '/' ? '/' : path}`)
    dispatchEvent(new PopStateEvent('popstate'))
  }, [localeOk, path])

  const [countryCode, setCountryCode] = useState(storedCountry)
  const setCountry = (code: string) => {
    setCountryCode(code)
    try {
      localStorage.setItem('apx-country', code)
    } catch {
      /* private mode: the choice just lasts for this visit */
    }
  }
  const country = countries.find((c) => c.code === countryCode) ?? countries[0]
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'dark')
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    setTheme(next)
    try {
      localStorage.setItem('apx-theme', next)
    } catch {
      /* private mode: the choice just lasts for this visit */
    }
  }
  const [rfq, setRfqState] = useState<Record<string, RfqItem>>({})
  const [rfqOpen, setRfqOpen] = useState(false)
  const [coa, setCoa] = useState<{ sku: Sku; batch?: string } | null>(null)
  const [menuPath, setMenuPath] = useState<string | null>(null) // menu closes itself on navigation
  const menuOpen = menuPath === path

  if (!localeOk) return null

  const t = (key: string) => translate(locale, key)
  const count = Object.keys(rfq).length

  const page = () => {
    const [a, b] = route
    if (!a) return <Home />
    if (a === 'products') return <Catalog />
    if (a === 'culinary') return <Catalog division={1} />
    if (a === 'wellness') return <Catalog division={2} />
    if (a === 'compliance') return <Compliance />
    if (a === 'sourcing') return <Sourcing />
    if (a === 'privacy') return <Privacy />
    if (a === 'admin' && Admin)
      return (
        <Suspense>
          <Admin />
        </Suspense>
      )
    if (a === 'quote')
      return (
        <>
          <title>Request a wholesale quote | Apex Imports</title>
          <Banner title={t('cta.quote')} crumbs={[{ label: t('cta.quote') }]} />
          <section className="wrap narrow">
            <RfqForm />
          </section>
        </>
      )
    if (a === 'contact')
      return (
        <>
          <title>Contact | Apex Imports</title>
          <Banner title="Contact us" crumbs={[{ label: 'Contact' }]} />
          <section className="wrap">
            <div className="two-col contact">
              <div className="panel">
                <h2>Contact details</h2>
                <p>
                  {company.name}
                  <br />
                  {company.address}
                </p>
                {wa && (
                  <p>
                    <a href={`tel:+${wa}`}>{waNumber}</a>
                    <br />
                    <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener">
                      Message on WhatsApp
                    </a>
                  </p>
                )}
                {company.email && (
                  <p>
                    <a href={`mailto:${company.email}`}>{company.email}</a>
                  </p>
                )}
              </div>
              <div>
                <h2>Contact form</h2>
                <ContactForm />
              </div>
            </div>
          </section>
        </>
      )
    const sku = a === 'product' && skus.find((s) => s.id === b)
    if (sku) return <Product sku={sku} key={sku.id} />
    return (
      <>
        <title>Page not found | Apex Imports</title>
        <Banner title="This page does not exist" />
        <section className="wrap narrow">
          <p>
            The address may have changed. Start again from the <Link to="/">homepage</Link>.
          </p>
        </section>
      </>
    )
  }

  return (
    <AppCtx
      value={{
        locale,
        t,
        country,
        setCountry,
        rfq,
        setRfq: (id, patch, open) => {
          setRfqState((r) => {
            const { [id]: current, ...rest } = r
            return patch ? { ...rest, [id]: { ...current, ...patch } } : rest
          })
          if (open) setRfqOpen(true)
        },
        openRfq: () => setRfqOpen(true),
        openCoa: (sku, batch) => setCoa({ sku, batch }),
      }}
    >
      {locales.map((l) => (
        <link key={l} rel="alternate" hrefLang={l} href={`${BASE}/${l}/${route.join('/')}`} />
      ))}
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <Link to="/" className="brand">
          <img src={`${BASE}/logo.jpg`} alt="" width="44" height="44" style={{ borderRadius: '50%' }} />
          Apex Imports
        </Link>
        <button className="menu-btn" aria-expanded={menuOpen} onClick={() => setMenuPath(menuOpen ? null : path)}>
          {t('nav.menu')}
        </button>
        <nav className={menuOpen ? 'open' : ''} aria-label="Main">
          {([1, 2] as const).map((d) => (
            <div className="menu" key={d}>
              <Link to={divisions[d].path}>{t(d === 1 ? 'nav.culinary' : 'nav.wellness')}</Link>
              <ul>
                {skus
                  .filter((s) => s.division === d)
                  .map((s) => (
                    <li key={s.id}>
                      <Link to={`/product/${s.id}`}>{s.name}</Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
          <Link to="/compliance">{t('nav.compliance')}</Link>
          <Link to="/sourcing">{t('nav.sourcing')}</Link>
          <Link to="/contact">{t('nav.contact')}</Link>
          {locales.length > 1 &&
            locales.map((l) => (
              <a key={l} href={`${BASE}/${l}/${route.join('/')}`} aria-current={l === locale || undefined}>
                {l.toUpperCase()}
              </a>
            ))}
          <button className="theme-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? '☀︎ Light' : '☾ Dark'}
          </button>
        </nav>
        <label className="country">
          <span className="sr-only">{t('country.label')}</span>
          <select value={country.code} onChange={(e) => setCountry(e.target.value)}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" onClick={() => setRfqOpen(true)}>
          {t('cta.quote')}
          {count > 0 && ` (${count})`}
        </button>
      </header>

      <main id="main">{page()}</main>

      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <strong>{company.name}</strong>
            <p>
              KBO/BCE enterprise number: {company.kbo}
              <br />
              VAT/BTW: {company.vat}
              <br />
              Registered office: {company.address}
            </p>
            {wa && (
              <p>
                <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener">
                  WhatsApp: {waNumber}
                </a>
                <a href={`tel:+${wa}`}>Call: {waNumber}</a>
              </p>
            )}
          </div>
          <div>
            <Link to={divisions[1].path}>{divisions[1].title}</Link>
            <Link to={divisions[2].path}>{divisions[2].title}</Link>
            <Link to="/compliance">{t('nav.compliance')}</Link>
            <Link to="/sourcing">{t('nav.sourcing')}</Link>
          </div>
          <div>
            <Link to="/products">{t('nav.products')}</Link>
            <Link to="/quote">{t('cta.quote')}</Link>
            <Link to="/contact">{t('nav.contact')}</Link>
            <Link to="/privacy">Privacy and cookies</Link>
            {Admin && <Link to="/admin">Edit content (dev only)</Link>}
            <p>Wholesale supply to registered businesses only. No retail sales.</p>
          </div>
        </div>
      </footer>

      <div className="fab">
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" aria-label="Chat on WhatsApp" title="WhatsApp">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
          </a>
        )}
        <Link to="/contact" aria-label="Contact form" title="Contact form">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z" />
            <path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1" />
          </svg>
        </Link>
      </div>

      <Dialog open={rfqOpen} onClose={() => setRfqOpen(false)} className="drawer" label={t('cta.quote')}>
        <h2>{t('cta.quote')}</h2>
        <RfqForm />
      </Dialog>
      <Dialog open={!!coa} onClose={() => setCoa(null)} className="modal" label="Sample certificate of analysis">
        {coa && <CoaPreview {...coa} />}
      </Dialog>
    </AppCtx>
  )
}
