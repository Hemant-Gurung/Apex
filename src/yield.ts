// Guaranteed minimum active-compound yield for a batch: quantity × standardisation spec.
export const minYield = (qty: number, pct: number) => (qty * pct) / 100

export function fmtAmount(v: number, unit: 'kg' | 'L') {
  const [big, small] = unit === 'kg' ? ['kg', 'g'] : ['L', 'ml']
  return v >= 1 ? `${+v.toFixed(2)} ${big}` : `${+(v * 1000).toFixed(1)} ${small}`
}
