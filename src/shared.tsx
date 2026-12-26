import { createContext, useContext, useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react'
import type { Sku } from './content/products'
import { company, type Country } from './content/site'

import { BASE, t } from './locale'

export { BASE, locale, locales, t } from './locale'

export function navigate(to: string) {
  history.pushState(null, '', to)
  dispatchEvent(new PopStateEvent('popstate'))
  scrollTo(0, 0)
}

export type RfqItem = { qty?: number; tier?: string }

type App = {
  locale: string
  t: typeof t
  country: Country
  setCountry: (code: string) => void
  rfq: Record<string, RfqItem>
  /** Merge a patch into a quote line (null removes it); `open` also opens the quote drawer. */
  setRfq: (id: string, patch: RfqItem | null, open?: boolean) => void
  openRfq: () => void
  openCoa: (sku: Sku, batch?: string) => void
}

export const AppCtx = createContext<App>(null!)
export const useApp = () => useContext(AppCtx)

export function Link({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const href = `${BASE}/${useApp().locale}${to}`
  return (
    <a
      {...rest}
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
        e.preventDefault()
        navigate(href)
      }}
    />
  )
}

// Client-supplied photography lives in public/images/ under the spec's naming convention.
// Until a file is delivered, the frame shows which one is expected.
export function Photo({ name, alt, ratio }: { name: string; alt: string; ratio: string }) {
  return (
    <figure className="photo" style={{ aspectRatio: ratio }}>
      <figcaption>Photo pending: {name || 'no file name set'}</figcaption>
      <img
        src={`${BASE}/images/${name}`}
        alt={alt}
        loading="lazy"
        // In development the frame stays and names the missing file; on the live site it is dropped.
        onError={(e) => ((import.meta.env.DEV ? e.currentTarget : e.currentTarget.parentElement!).hidden = true)}
      />
    </figure>
  )
}

// Page header: photo banner with the title bottom-left and the breadcrumb bottom-right.
// The drawn ridge line shows until the client's banner photo is in public/images/.
export function Banner(p: {
  title: string
  eyebrow?: string
  crumbs?: { label: string; to?: string }[]
  image?: string
  images?: string[] // more than one: the background fades to the next photo every 3 seconds
  tall?: boolean
  children?: ReactNode
}) {
  const images = p.images?.length ? p.images : [p.image ?? 'apx-hero-himalayan-peaks-01.jpg']
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (images.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setShown((i) => (i + 1) % images.length), 3000)
    return () => clearInterval(timer)
  }, [images.length])
  return (
    <header className={p.tall ? 'banner tall' : 'banner'}>
      <svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <polygon fill="#2c3440" points="0,600 0,330 120,290 230,340 360,180 450,260 560,120 650,230 760,90 860,240 980,150 1090,280 1210,170 1330,300 1450,220 1600,310 1600,600" />
        <polyline fill="none" stroke="#D4AF37" strokeOpacity=".7" strokeWidth="1.5" points="0,330 120,290 230,340 360,180 450,260 560,120 650,230 760,90 860,240 980,150 1090,280 1210,170 1330,300 1450,220 1600,310" />
        <polygon fill="#20262f" points="0,600 0,430 150,380 300,440 420,340 560,420 700,310 820,410 960,330 1100,430 1250,350 1400,440 1600,380 1600,600" />
        <polygon fill="#161b22" points="0,600 0,520 200,470 380,530 560,460 760,520 940,470 1140,530 1340,480 1600,530 1600,600" />
      </svg>
      {images.map((name, i) => (
        <img
          key={name}
          className={i === shown ? 'on' : ''}
          src={`${BASE}/images/${name}`}
          alt=""
          fetchPriority={i ? 'low' : 'high'}
          onError={(e) => (e.currentTarget.hidden = true)}
        />
      ))}
      <div className="wrap banner-inner">
        <div>
          {p.eyebrow && <p className="eyebrow">{p.eyebrow}</p>}
          <h1>{p.title}</h1>
          {p.children}
        </div>
        {p.crumbs && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{t('nav.home')}</Link>
            {p.crumbs.map((c) =>
              c.to ? (
                <Link key={c.label} to={c.to}>
                  {c.label}
                </Link>
              ) : (
                <span key={c.label} aria-current="page">
                  {c.label}
                </span>
              ),
            )}
          </nav>
        )}
      </div>
    </header>
  )
}

export function Dialog(p: { open: boolean; onClose: () => void; className: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (p.open && !d.open) d.showModal()
    if (!p.open && d.open) d.close()
  }, [p.open])
  return (
    <dialog
      ref={ref}
      className={p.className}
      aria-label={p.label}
      onClose={p.onClose}
      onClick={(e) => e.target === ref.current && p.onClose()}
    >
      {p.open && (
        <>
          <button className="close" onClick={p.onClose}>
            {t('Close')}
          </button>
          {p.children}
        </>
      )}
    </dialog>
  )
}

const lines = (v: unknown, pre = ''): string[] =>
  v && typeof v === 'object'
    ? Object.entries(v).flatMap(([k, x]) => lines(x, pre ? `${pre}.${k}` : k))
    : v === '' || v == null
      ? []
      : [`${pre}: ${v}`]

/** The request as a ready-to-send email to the company address. */
export const mailtoFor = (payload: unknown) =>
  `mailto:${company.email}?subject=${encodeURIComponent(t('Apex Imports website enquiry'))}&body=${encodeURIComponent(lines(payload).join('\n'))}`

export async function send(payload: unknown) {
  // ponytail: posts straight to the CRM webhook. Turnstile, VIES lookup and the receipt emails
  // need a server endpoint (secret keys, CORS); point this at it when it exists.
  const url = import.meta.env.VITE_RFQ_WEBHOOK
  if (!url) {
    // ponytail: no form endpoint yet, so the request opens in the buyer's own email app, ready to send.
    // Set VITE_RFQ_WEBHOOK (CRM or form service) to send from the page instead.
    location.href = mailtoFor(payload)
    return 'unconfigured' as const
  }
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    return r.ok ? ('sent' as const) : ('error' as const)
  } catch {
    return 'error' as const
  }
}
