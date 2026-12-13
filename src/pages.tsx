import { useState, type FormEvent } from 'react'
import { fmtAlt, skus, type Sku } from './content/products'
import { company, compliance, countries, divisions, home, privacy, sourcing } from './content/site'
import { Banner, Link, Photo, useApp } from './shared'
import { fmtAmount, minYield } from './yield'

const MAX_ALT = 5000
const pct = (m: number) => `${(m / MAX_ALT) * 100}%`

function Elevation() {
  return (
    <div className="elev">
      <p className="legend">
        <span className="swatch d1" /> {divisions[1].title}
        <span className="swatch d2" /> {divisions[2].title}
      </p>
      {[...skus]
        .sort((a, b) => b.alt[1] - a.alt[1])
        .map((s) => (
          <Link to={`/product/${s.id}`} className="elev-row" key={s.id}>
            <span>
              {s.name} <small>{fmtAlt(s.alt)}</small>
            </span>
            <span className="elev-track">
              <span className={`elev-bar d${s.division}`} style={{ left: pct(s.alt[0]), width: pct(s.alt[1] - s.alt[0]) }} />
            </span>
          </Link>
        ))}
      <div className="elev-row axis" aria-hidden="true">
        <span />
        <span className="elev-ticks">
          {[0, 1000, 2000, 3000, 4000, 5000].map((m) => (
            <span key={m}>{m.toLocaleString('en')} m</span>
          ))}
        </span>
      </div>
    </div>
  )
}

export function Home() {
  const { t, openRfq } = useApp()
  return (
    <>
      <title>Apex Imports: Himalayan botanicals for European trade buyers</title>
      <Banner title={home.title} tall>
        <p>{home.intro}</p>
        <div className="actions">
          <button className="btn" onClick={openRfq}>
            {t('cta.quote')}
          </button>
          <Link className="btn ghost" to="/compliance">
            {home.secondaryCta}
          </Link>
        </div>
      </Banner>

      <section className="wrap">
        <h2>{t('nav.products')}</h2>
        <ProductGrid items={skus} />
      </section>

      <section className="wrap gateway">
        {([1, 2] as const).map((d) => (
          <Link to={divisions[d].path} className="gate" key={d}>
            <span className="numeral">{divisions[d].numeral}</span>
            <h2>{divisions[d].title}</h2>
            <p>{divisions[d].angle}</p>
            <p className="gate-list">
              {skus
                .filter((s) => s.division === d)
                .map((s) => s.name)
                .join(', ')}
            </p>
          </Link>
        ))}
      </section>

      <section className="wrap">
        <h2>{home.elevationTitle}</h2>
        <p className="lede">{home.elevationIntro}</p>
        <Elevation />
      </section>

      <section className="wrap values">
        {home.values.map((v) => (
          <div key={v.title}>
            <h3>{v.title}</h3>
            <p>{v.text}</p>
          </div>
        ))}
      </section>

      <section className="wrap">
        <h2>{home.standardsTitle}</h2>
        <ul className="badges">
          {home.standards.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="wrap quote-band">
        <div>
          <h2>{home.quoteTitle}</h2>
          <p>{home.quoteText}</p>
        </div>
        <button className="btn" onClick={openRfq}>
          {t('cta.quote')}
        </button>
      </section>
    </>
  )
}

function Filter({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="filter" role="group" aria-label={label}>
      <span>{label}</span>
      {['', ...options].map((o) => (
        <button key={o} aria-pressed={value === o} onClick={() => onChange(o)}>
          {o || 'All'}
        </button>
      ))}
    </div>
  )
}

function ProductGrid({ items }: { items: Sku[] }) {
  const { t, setRfq } = useApp()
  return (
    <div className="grid">
      {items.map((s) => (
        <article className="card" key={s.id}>
          <Link to={`/product/${s.id}`}>
            <Photo name={s.images[0]} alt={s.name} ratio="1 / 1" />
            <h2>{s.name}</h2>
            <p className="latin">{s.latin || s.aka}</p>
            <p>{fmtAlt(s.alt)}</p>
          </Link>
          <button className="btn ghost" onClick={() => setRfq(s.id, {}, true)}>
            {t('cta.add')}
          </button>
        </article>
      ))}
    </div>
  )
}

export function Catalog({ division }: { division?: 1 | 2 }) {
  const { t } = useApp()
  const [sensory, setSensory] = useState('')
  const [app, setApp] = useState('')
  const div = division ? divisions[division] : null
  const title = div?.title ?? t('nav.products')
  const all = skus.filter((s) => !division || s.division === division)
  const shown = all.filter((s) => (!sensory || s.sensory.includes(sensory)) && (!app || s.apps.includes(app)))
  const uniq = (k: 'sensory' | 'apps') => [...new Set(all.flatMap((s) => s[k]))]
  return (
    <>
      <title>{`${title} | Apex Imports`}</title>
      <Banner title={title} crumbs={[...(div ? [{ label: t('nav.products'), to: '/products' }] : []), { label: title }]}>
        {div && <p>{div.angle}</p>}
      </Banner>
      <section className="wrap">
      {division && uniq('sensory').length > 0 && (
        <div className="filters">
          <Filter label="Sensory profile" options={uniq('sensory')} value={sensory} onChange={setSensory} />
          <Filter label="Application" options={uniq('apps')} value={app} onChange={setApp} />
        </div>
      )}
      <ProductGrid items={shown} />
      {shown.length === 0 && <p>No product matches both filters. Clear one to see more.</p>}
      </section>
    </>
  )
}

function Calculator({ sku }: { sku: Sku }) {
  const { setRfq } = useApp()
  const [min, max] = sku.range
  const [raw, setRaw] = useState(Math.max(min, 25 > max ? min : 25))
  const qty = Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : min
  return (
    <div className="panel">
      <h2>Batch yield calculator</h2>
      <p>Enter a batch size to see the minimum active-compound content guaranteed by our standardisation spec.</p>
      <div className="calc-inputs">
        <label>
          Batch size ({sku.unit})
          <input type="number" min={min} max={max} step="any" value={Number.isFinite(raw) ? raw : ''} onChange={(e) => setRaw(e.target.valueAsNumber)} />
        </label>
        <input type="range" aria-label={`Batch size in ${sku.unit}`} min={min} max={max} step={min < 1 ? 0.5 : 1} value={qty} onChange={(e) => setRaw(e.target.valueAsNumber)} />
      </div>
      {sku.compounds.length ? (
        <table>
          <thead>
            <tr>
              <th>Compound</th>
              <th>Spec</th>
              <th>Guaranteed minimum in {qty} {sku.unit}</th>
            </tr>
          </thead>
          <tbody>
            {sku.compounds.map((c) => (
              <tr key={c.name}>
                <td>
                  {c.name}
                  {c.note && <small> ({c.note})</small>}
                </td>
                <td>&gt;{c.pct}%</td>
                <td className="num">{fmtAmount(minYield(qty, c.pct), sku.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="note">
          This product has no standardisation spec expressed per kilogram, so no yield is calculated. Measured values are
          reported on each batch certificate.
        </p>
      )}
      <button className="btn" onClick={() => setRfq(sku.id, { qty }, true)}>
        Add {qty} {sku.unit} to quote
      </button>
    </div>
  )
}

export function Product({ sku }: { sku: Sku }) {
  const { t, country, setRfq, openCoa } = useApp()
  const div = divisions[sku.division]
  const facts = [
    ['Origin', `${sku.origin} (${fmtAlt(sku.alt)})`],
    ['Profile', sku.profile],
    ['Typical buyers', sku.buyers],
    ['Packaging', sku.packaging],
    ...(sku.incoterms ? [['Incoterms', sku.incoterms]] : []),
  ]
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: sku.name,
    alternateName: sku.aka,
    description: sku.profile,
    category: div.title,
    countryOfOrigin: 'NP',
    brand: { '@type': 'Organization', name: company.name },
  }
  return (
    <>
      <title>{`${sku.name} wholesale | Apex Imports`}</title>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Banner title={sku.name} crumbs={[{ label: div.title, to: div.path }, { label: sku.name }]}>
        <p className="latin">
          {sku.aka}
          {sku.latin && (
            <>
              , <i>{sku.latin}</i>
            </>
          )}
        </p>
      </Banner>
      <section className="wrap">
      <div className="product">
        <div className="gallery">
          <Photo name={sku.images[0]} alt={`${sku.name} macro detail`} ratio="4 / 5" />
          {sku.images.slice(1).map((n) => (
            <Photo key={n} name={n} alt={`${sku.name} bulk packaging`} ratio="3 / 2" />
          ))}
        </div>
        <div>
          <dl className="facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="actions">
            <button className="btn" onClick={() => setRfq(sku.id, {}, true)}>
              {t('cta.quote')}
            </button>
            <button className="btn ghost" onClick={() => openCoa(sku)}>
              {t('cta.coa')}
            </button>
          </div>
          <p className="country-badge">
            Shipping to {country.name}: the batch lab report is prepared against {country.regulator} requirements.{' '}
            <button className="link" onClick={() => setRfq(sku.id, {}, true)}>
              Request the {country.regulator} report
            </button>
          </p>
        </div>
      </div>

      <div className="two-col">
        <Calculator sku={sku} />
        <div className="panel">
          <h2>Volume tiers</h2>
          <p>Pricing is quoted per tier and destination.</p>
          <table>
            <tbody>
              {sku.tiers.map((tier) => (
                <tr key={tier}>
                  <td>{tier}</td>
                  <td className="num">
                    <button className="link" onClick={() => setRfq(sku.id, { tier }, true)}>
                      Quote this tier
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2>Compliance and lab standards</h2>
          <ul className="checks">
            {sku.compliance.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </div>
      </section>
    </>
  )
}

function BatchLookup() {
  const { openCoa } = useApp()
  const [error, setError] = useState('')
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const batch = String(new FormData(e.currentTarget).get('batch')).trim().toUpperCase()
    const code = /^APX-([A-Z]{3})-\d{4}-\d{2}$/.exec(batch)?.[1]
    const sku = skus.find((s) => s.code === code)
    if (!sku) return setError(`"${batch}" is not a batch number we recognise. The format is APX-TIM-2025-01; check the label and try again.`)
    setError('')
    openCoa(sku, batch)
  }
  return (
    <form className="lookup" onSubmit={onSubmit}>
      <label>
        Batch lot number
        <input name="batch" required placeholder="APX-TIM-2025-01" autoComplete="off" spellCheck={false} />
      </label>
      <button className="btn">Preview certificate</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  )
}

export function Compliance() {
  const { t, country, setCountry, openCoa } = useApp()
  const c = compliance
  return (
    <>
      <title>Compliance and lab testing | Apex Imports</title>
      <Banner title={c.title} crumbs={[{ label: c.title }]}>
        <p>{c.intro}</p>
      </Banner>
      <section className="wrap">
      <div className="values">
        {c.tests.map((x) => (
          <div key={x.title}>
            <h3>{x.title}</h3>
            <p>{x.text}</p>
            <p className="note">{x.lab}</p>
          </div>
        ))}
      </div>

      <h2>{c.workflowTitle}</h2>
      <ol className="workflow">
        {c.workflow.map((w) => (
          <li key={w.title}>
            <h3>{w.title}</h3>
            <p>{w.text}</p>
          </li>
        ))}
      </ol>

      <div className="two-col">
        <div className="panel">
          <h2>{c.countryTitle}</h2>
          <p>{c.countryIntro}</p>
          <div className="filter" role="group" aria-label={t('country.label')}>
            {countries.map((x) => (
              <button key={x.code} aria-pressed={x.code === country.code} onClick={() => setCountry(x.code)}>
                {x.name}
              </button>
            ))}
          </div>
          <p className="country-badge">
            Reports for {country.name} are prepared against {country.regulator} requirements.
          </p>
        </div>
        <div className="panel">
          <h2>{c.lookupTitle}</h2>
          <p>{c.lookupIntro}</p>
          <BatchLookup />
        </div>
      </div>

      <h2>{c.repoTitle}</h2>
      <table className="repo">
        <tbody>
          {skus.map((s) => (
            <tr key={s.id}>
              <td>
                <Link to={`/product/${s.id}`}>{s.name}</Link>
              </td>
              <td>{s.compliance[0]}</td>
              <td className="num">
                <button className="link" onClick={() => openCoa(s)}>
                  {t('cta.coa')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </section>
    </>
  )
}

export function Sourcing() {
  return (
    <>
      <title>Sourcing in Nepal | Apex Imports</title>
      <Banner title={sourcing.title} crumbs={[{ label: sourcing.title }]} image="apx-origin-harvest-valley-01.webp">
        <p>{sourcing.intro}</p>
      </Banner>
      <section className="wrap">
      <div className="story">
        <Photo name="apx-origin-harvest-valley-01.webp" alt="Harvest valley in the Nepali Himalaya" ratio="3 / 2" />
        <div>
          {sourcing.sections.map((s) => (
            <div key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
      </section>
    </>
  )
}

export function Privacy() {
  return (
    <>
      <title>Privacy and cookies | Apex Imports</title>
      <Banner title={privacy.title} crumbs={[{ label: privacy.title }]} />
      <section className="wrap narrow">
        {privacy.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </section>
    </>
  )
}
