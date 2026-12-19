import { useState, type ChangeEvent, type FormEvent } from 'react'
import { skus, type Sku } from './content/products'
import { businessTypes, company, countries, divisions, documents } from './content/site'
import { mailtoFor, send, t, useApp } from './shared'

type Status = 'idle' | 'sending' | Awaited<ReturnType<typeof send>>

function Outcome({ status, email, payload }: { status: Status; email: string; payload: unknown }) {
  if (status === 'sent') return <p role="status">{t('Request sent. The wholesale desk will reply to {email}.', { email })}</p>
  if (status === 'error')
    return (
      <p className="error" role="alert">
        {t('The request could not be sent. Check your connection and send it again; your entries are still here.')}
      </p>
    )
  if (status === 'unconfigured')
    return (
      <p role="status">
        {t('Your email app has opened with the request filled in: press send there to deliver it to {email}.', { email: company.email })}{' '}
        <a href={mailtoFor(payload)}>{t('If nothing opened, open the email again')}</a>.
      </p>
    )
  return null
}

export function ContactForm() {
  const [status, setStatus] = useState<Status>('idle')
  const [payload, setPayload] = useState<Record<string, unknown>>({})

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const p = { type: 'contact', ...Object.fromEntries(new FormData(e.currentTarget)) }
    setPayload(p)
    setStatus('sending')
    setStatus(await send(p))
  }

  if (status === 'sent') return <Outcome status={status} email={String(payload.email)} payload={payload} />

  return (
    <form className="contact-form" onSubmit={onSubmit}>
      <label>
        {t('Name')} *
        <input required name="name" autoComplete="name" />
      </label>
      <label>
        {t('Email')} *
        <input required type="email" name="email" autoComplete="email" />
      </label>
      <label>
        {t('Phone')}
        <input type="tel" name="phone" autoComplete="tel" placeholder="+32 470 12 34 56" />
      </label>
      <label>
        {t('Subject')} *
        <input required name="subject" />
      </label>
      <label className="full">
        {t('Message')}
        <textarea name="message" rows={6} />
      </label>
      <div className="full">
        <button className="btn" disabled={status === 'sending'}>
          {t(status === 'sending' ? 'Sending…' : 'Send message')}
        </button>
        <Outcome status={status} email="" payload={payload} />
      </div>
    </form>
  )
}

const steps = ['Company', 'Delivery', 'Products', 'Documents'].map((s) => t(s))

export function RfqForm() {
  const { rfq, setRfq, country, setCountry, locale } = useApp()
  const [step, setStep] = useState(0)
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [f, setF] = useState({
    company: '',
    type: '',
    vat: '',
    contact: '',
    email: '',
    country: country.code,
    destination: '',
    notes: '',
  })
  const [docs, setDocs] = useState(['COA'])
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value })

  const payload = {
    type: 'rfq',
    locale,
    company: { name: f.company, businessType: f.type, vat: f.vat, contact: f.contact, email: f.email },
    delivery: { country: f.country, destination: f.destination },
    items: Object.entries(rfq).map(([id, item]) => {
      const sku = skus.find((s) => s.id === id)!
      return { sku: id, code: sku.code, division: sku.division, tier: item.tier, quantity: item.qty, unit: sku.unit }
    }),
    documents: docs,
    notes: f.notes,
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (step === 2 && !payload.items.length) return setError(t('Select at least one product to quote.'))
    if (step < steps.length - 1) return setStep(step + 1)
    setStatus('sending')
    setStatus(await send(payload))
  }

  if (status === 'sent') return <Outcome status={status} email={f.email} payload={payload} />

  return (
    <form className="rfq" onSubmit={onSubmit}>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined}>
            {s}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <label>
            {t('country.label')}
            {/* Also sets the site-wide country, so product pages name the right food authority. */}
            <select
              value={f.country}
              onChange={(e) => {
                setF({ ...f, country: e.target.value })
                setCountry(e.target.value)
              }}
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('Company name')}
            <input required value={f.company} onChange={set('company')} autoComplete="organization" />
          </label>
          <label>
            {t('Business type')}
            <select required value={f.type} onChange={set('type')}>
              <option value="">{t('Choose one')}</option>
              {businessTypes.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label>
            {t('VAT or company registration number')}
            {/* ponytail: format check only. A live VIES lookup needs a server-side proxy (VIES has no CORS). */}
            <input
              required
              value={f.vat}
              onChange={(e) => setF({ ...f, vat: e.target.value.toUpperCase().replace(/[\s.]/g, '') })}
              pattern="[A-Z]{2}[0-9A-Z]{8,12}"
              title={t('Country code followed by 8 to 12 characters, for example BE0123456789')}
              placeholder="BE0123456789"
            />
          </label>
          <label>
            {t('Your name')}
            <input required value={f.contact} onChange={set('contact')} autoComplete="name" />
          </label>
          <label>
            {t('Business email')}
            <input required type="email" value={f.email} onChange={set('email')} autoComplete="email" />
          </label>
        </>
      )}

      {step === 1 && (
        <>
          <label>
            {t('Delivery port or city')}
            <input required value={f.destination} onChange={set('destination')} placeholder={t('Antwerp')} />
          </label>
        </>
      )}

      {step === 2 &&
        ([1, 2] as const).map((d) => (
          <fieldset key={d}>
            <legend>{divisions[d].title}</legend>
            {skus
              .filter((s) => s.division === d)
              .map((s) => {
                const item = rfq[s.id]
                return (
                  <div className="rfq-item" key={s.id}>
                    <label className="check">
                      <input type="checkbox" checked={!!item} onChange={(e) => setRfq(s.id, e.target.checked ? {} : null)} />
                      {s.name}
                      {item?.qty != null && ` (${item.qty} ${s.unit})`}
                    </label>
                    {item && (
                      <select
                        required
                        aria-label={t('Volume for {product}', { product: s.name })}
                        value={item.tier ?? ''}
                        onChange={(e) => setRfq(s.id, { tier: e.target.value })}
                      >
                        <option value="">{t('Choose volume')}</option>
                        {s.tiers.map((tier) => (
                          <option key={tier}>{tier}</option>
                        ))}
                      </select>
                    )}
                  </div>
                )
              })}
          </fieldset>
        ))}

      {step === 3 && (
        <>
          <fieldset>
            <legend>{t('Documents you need')}</legend>
            {documents.map((d) => (
              <label className="check" key={d}>
                <input
                  type="checkbox"
                  checked={docs.includes(d)}
                  onChange={(e) => setDocs(e.target.checked ? [...docs, d] : docs.filter((x) => x !== d))}
                />
                {d}
              </label>
            ))}
          </fieldset>
          <label>
            {t('Anything else we should know (optional)')}
            <textarea rows={3} value={f.notes} onChange={set('notes')} />
          </label>
          <label className="check">
            <input type="checkbox" required />
            {t('Apex Imports may use these details to answer this request.')}
          </label>
        </>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <Outcome status={status} email={f.email} payload={payload} />
      <div className="actions">
        {step > 0 && (
          <button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>
            {t('Back')}
          </button>
        )}
        <button className="btn" disabled={status === 'sending'}>
          {t(step < steps.length - 1 ? 'Continue' : status === 'sending' ? 'Sending…' : 'Send quote request')}
        </button>
      </div>
    </form>
  )
}

const FREEMAIL = /@(gmail|googlemail|yahoo|hotmail|outlook|live|icloud|proton|protonmail|gmx)\./i

export function CoaPreview({ sku, batch }: { sku: Sku; batch?: string }) {
  const { country } = useApp()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const payload = { type: 'coa_request', sku: sku.id, batch, country: country.code, email }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (FREEMAIL.test(email)) return setError(t('Use your company email address; certificates are released to businesses only.'))
    setError('')
    setStatus('sending')
    setStatus(await send(payload))
  }

  return (
    <>
      <h2>{t('Certificate of analysis')}</h2>
      <div className="coa">
        <span className="watermark" aria-hidden="true">
          {t('Sample')}
        </span>
        <dl className="facts">
          <div>
            <dt>{t('Product')}</dt>
            <dd>
              {sku.name}
              {sku.latin && (
                <>
                  , <i>{sku.latin}</i>
                </>
              )}
            </dd>
          </div>
          <div>
            <dt>{t('Batch')}</dt>
            <dd>{batch ?? `APX-${sku.code}-YYYY-NN`}</dd>
          </div>
          <div>
            <dt>{t('Prepared for')}</dt>
            <dd>
              {country.name} ({country.regulator})
            </dd>
          </div>
        </dl>
        <table>
          <thead>
            <tr>
              <th>{t('Test')}</th>
              <th>{t('Result')}</th>
            </tr>
          </thead>
          <tbody>
            {sku.compliance.map((c) => (
              <tr key={c}>
                <td>{c}</td>
                <td>{t('Reported per batch')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">
        {t('This is a sample layout, not a laboratory result. The signed certificate with measured values is sent on request.')}
      </p>
      {status === 'sent' ? (
        <Outcome status={status} email={email} payload={payload} />
      ) : (
        <form className="lookup" onSubmit={onSubmit}>
          <label>
            {t('Business email')}
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <button className="btn" disabled={status === 'sending'}>
            {t('Request full certificate')}
          </button>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Outcome status={status} email={email} payload={payload} />
        </form>
      )}
    </>
  )
}
