// Content editor for src/content/*.json. Loaded in development only (see App.tsx); saving goes
// through the dev-server endpoint in vite.config.ts. There is no login because it never ships.
import { useState } from 'react'
// The raw English files, not the translated view: this screen edits the originals.
import productData from './content/products.json'
import type { Sku } from './content/products'
import siteData from './content/site.json'
import { Banner } from './shared'

type Json = string | number | Json[] | { [k: string]: Json }

const LABELS: Record<string, string> = {
  id: 'URL id (lowercase, hyphens)',
  code: 'Batch code (3 letters, as in APX-TIM-2025-01)',
  division: 'Division (1 or 2)',
  aka: 'Also known as',
  latin: 'Latin name',
  alt: 'Altitude range in metres (from, to)',
  unit: 'Unit (kg or L)',
  tiers: 'Volume tiers',
  range: 'Calculator batch range (min, max)',
  compounds: 'Standardised compounds (used by the yield calculator)',
  pct: 'Guaranteed minimum %',
  apps: 'Applications (filter)',
  sensory: 'Sensory profile (filter)',
  images: 'Image file names in public/images/',
  kbo: 'KBO/BCE enterprise number',
  vat: 'VAT/BTW number',
  email: 'Contact email shown on the contact page (empty hides it)',
  whatsapp: 'Phone / WhatsApp number with country code (empty hides the links)',
  legalForm: 'Legal form',
  owner: 'Owner (sole proprietor)',
}
const label = (k: string) => LABELS[k] ?? k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())

// Shape of a new item for lists that can be empty, where there is nothing to copy the shape from.
const TEMPLATES: Record<string, Json> = { compounds: { name: '', pct: 0, note: '' } }

const blank = (v: Json): Json =>
  typeof v === 'string'
    ? ''
    : typeof v === 'number'
      ? 0
      : Array.isArray(v)
        ? v.length && v.every((x) => typeof x === 'number')
          ? v.map(() => 0) // fixed-length pair such as an altitude range
          : []
        : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]))

function Field({ name, value, onChange }: { name: string; value: Json; onChange: (v: Json) => void }) {
  if (typeof value === 'string')
    return (
      <label>
        {label(name)}
        <textarea rows={value.length > 70 ? 3 : 1} value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    )
  if (typeof value === 'number')
    return (
      <label>
        {label(name)}
        <input type="number" step="any" value={value} onChange={(e) => onChange(e.target.valueAsNumber || 0)} />
      </label>
    )
  if (Array.isArray(value)) {
    const setAt = (i: number, v: Json) => onChange(value.map((x, j) => (j === i ? v : x)))
    if (value.length && value.every((x) => typeof x === 'number'))
      return (
        <fieldset className="pair">
          <legend>{label(name)}</legend>
          {value.map((x, i) => (
            <input key={i} type="number" step="any" aria-label={`${label(name)} ${i + 1}`} value={x as number} onChange={(e) => setAt(i, e.target.valueAsNumber || 0)} />
          ))}
        </fieldset>
      )
    const template = TEMPLATES[name] ?? (typeof value[0] === 'object' ? blank(value[0]) : '')
    return (
      <fieldset>
        <legend>{label(name)}</legend>
        {value.map((x, i) => (
          <div className="list-item" key={i}>
            {typeof x === 'string' ? (
              <textarea rows={x.length > 70 ? 3 : 1} aria-label={`${label(name)} ${i + 1}`} value={x} onChange={(e) => setAt(i, e.target.value)} />
            ) : (
              <div className="group">
                {Object.entries(x as object).map(([k, v]) => (
                  <Field key={k} name={k} value={v} onChange={(nv) => setAt(i, { ...(x as object), [k]: nv })} />
                ))}
              </div>
            )}
            <button type="button" className="link" onClick={() => onChange(value.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="btn ghost" onClick={() => onChange([...value, structuredClone(template)])}>
          Add
        </button>
      </fieldset>
    )
  }
  return (
    <fieldset>
      <legend>{label(name)}</legend>
      {Object.entries(value).map(([k, v]) => (
        <Field key={k} name={k} value={v} onChange={(nv) => onChange({ ...value, [k]: nv })} />
      ))}
    </fieldset>
  )
}

function validate(products: Sku[]) {
  const seen = new Set<string>()
  for (const p of products) {
    const who = p.name || p.id || 'A new product'
    if (!p.name) return `${who} needs a name.`
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) return `${who} needs a URL id made of lowercase letters, digits and hyphens.`
    if (seen.has(p.id)) return `Two products share the URL id "${p.id}". Each needs its own.`
    seen.add(p.id)
    if (!/^[A-Z]{3}$/.test(p.code)) return `${who} needs a batch code of three capital letters.`
    if (p.division !== 1 && p.division !== 2) return `${who} must be in division 1 or 2.`
    if (p.unit !== 'kg' && p.unit !== 'L') return `${who} needs the unit kg or L.`
    if (p.alt[0] > p.alt[1] || p.range[0] > p.range[1]) return `${who} has a range whose first value is above its second.`
  }
  return ''
}

export default function Admin() {
  const [products, setProducts] = useState<Sku[]>(() => structuredClone(productData as Sku[]))
  const [site, setSite] = useState(() => structuredClone(siteData) as Record<string, Json>)
  // Tab and selected product live in the URL hash, so they survive the reload that follows a save.
  const [where, setWhere] = useState(() => location.hash.slice(1) || 'products/0')
  // The dev server reloads the page when a content file changes, so the confirmation is carried over.
  const [msg, setMsg] = useState(() => {
    const text = sessionStorage.getItem('apx-admin-saved') ?? ''
    sessionStorage.removeItem('apx-admin-saved')
    return { text, error: false }
  })
  const [tab, n] = where.split('/')
  const sel = Math.min(Number(n) || 0, products.length - 1)
  const go = (w: string) => {
    history.replaceState(null, '', `#${w}`)
    setWhere(w)
    setMsg({ text: '', error: false })
  }

  async function save() {
    const file = tab === 'products' ? 'products' : 'site'
    const error = file === 'products' ? validate(products) : ''
    if (error) return setMsg({ text: error, error: true })
    try {
      const r = await fetch(`/__admin/save?file=${file}`, { method: 'POST', body: JSON.stringify(file === 'products' ? products : site) })
      if (!r.ok) throw new Error()
      const text = `Saved to src/content/${file}.json.`
      sessionStorage.setItem('apx-admin-saved', text)
      setMsg({ text, error: false })
    } catch {
      setMsg({ text: 'Not saved: the dev server did not accept the change. Check that `npm run dev` is running.', error: true })
    }
  }

  const product = products[sel]
  return (
    <>
      <title>Content editor | Apex Imports</title>
      <Banner title="Content editor" />
      <section className="wrap admin">
      <p className="note">
        Local editing tool. Changes are written to the files in src/content/ and go live with the next deploy.
      </p>
      <div className="admin-layout">
        <nav aria-label="Content sections">
          <button aria-pressed={tab === 'products'} onClick={() => go('products/0')}>
            Products
          </button>
          {tab === 'products' && (
            <div className="sub">
              {products.map((p, i) => (
                <button key={i} aria-pressed={i === sel} onClick={() => go(`products/${i}`)}>
                  {p.name || 'New product'}
                </button>
              ))}
              <button
                onClick={() => {
                  setProducts([...products, blank(productData[0] as unknown as Json) as unknown as Sku])
                  go(`products/${products.length}`)
                }}
              >
                Add product
              </button>
            </div>
          )}
          {Object.keys(site).map((k) => (
            <button key={k} aria-pressed={tab === k} onClick={() => go(k)}>
              {label(k)}
            </button>
          ))}
        </nav>

        <form
          className="admin-form"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          {tab === 'products' && product && (
            <>
              <h2>{product.name || 'New product'}</h2>
              {Object.entries(product).map(([k, v]) => (
                <Field
                  key={`${sel}-${k}`}
                  name={k}
                  value={v as Json}
                  onChange={(nv) => setProducts(products.map((p, i) => (i === sel ? { ...p, [k]: nv } : p)))}
                />
              ))}
              <button
                type="button"
                className="link"
                onClick={() => {
                  if (!confirm(`Remove ${product.name || 'this product'}? It is only deleted from the file once you save.`)) return
                  setProducts(products.filter((_, i) => i !== sel))
                  go('products/0')
                }}
              >
                Remove this product
              </button>
            </>
          )}
          {tab !== 'products' && site[tab] !== undefined && (
            <Field key={tab} name={tab} value={site[tab]} onChange={(nv) => setSite({ ...site, [tab]: nv })} />
          )}
          <div className="save-bar">
            <button className="btn">Save {tab === 'products' ? 'products' : 'site content'}</button>
            {msg.text && (
              <span className={msg.error ? 'error' : ''} role={msg.error ? 'alert' : 'status'}>
                {msg.text}
              </span>
            )}
          </div>
        </form>
      </div>
      </section>
    </>
  )
}
