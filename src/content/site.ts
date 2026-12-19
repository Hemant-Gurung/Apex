// Site-wide information and page copy. The data lives in site.json: edit it at /en/admin
// (npm run dev) or by hand. Sourcing, compliance-workflow and privacy text is draft copy.
import { merge, overrides } from '../locale'
import raw from './site.json'

const data = merge(raw, overrides.site)

type Division = { path: string; numeral: string; title: string; angle: string }

export const site = data
export const { company, countries, businessTypes, documents, home, compliance, sourcing, privacy } = data
export const divisions = data.divisions as Record<1 | 2, Division>
export type Country = (typeof countries)[number]
