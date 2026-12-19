// Product catalogue. The data lives in products.json: edit it at /en/admin (npm run dev) or by hand.
import { merge, overrides } from '../locale'
import data from './products.json'

export type Unit = 'kg' | 'L'

export type Sku = {
  id: string
  code: string // batch-lot code, as in APX-TIM-2025-01
  division: 1 | 2
  name: string
  aka: string
  latin: string
  origin: string
  alt: [number, number] // metres
  profile: string
  buyers: string
  packaging: string
  incoterms?: string
  unit: Unit
  tiers: string[]
  range: [number, number] // calculator batch range, in `unit`
  // Only specs expressed as a share of product mass/volume, so a yield can be computed.
  compounds: { name: string; pct: number; note?: string }[]
  compliance: string[]
  sensory: string[]
  apps: string[]
  images: string[]
  available?: boolean // in stock in Belgium; everything else is forward-sourced to order
}

export const skus = (data as Sku[]).map((s) => merge(s, overrides.products?.[s.id]))

export const fmtAlt = ([lo, hi]: [number, number]) =>
  lo === hi ? `${lo.toLocaleString('en')} m` : `${lo.toLocaleString('en')}–${hi.toLocaleString('en')} m`
