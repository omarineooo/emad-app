import { ltr, fmt, fabricTotal, batchCalc } from './calc'

export const D = (s) => new Date(s + 'T00:00:00Z')
export const iso = (dt) => dt.toISOString().slice(0, 10)
export const addDays = (s, n) => { const x = D(s); x.setUTCDate(x.getUTCDate() + n); return iso(x) }
export const weekStart = (s) => addDays(s, -((D(s).getUTCDay() + 1) % 7)) // السبت أول الأسبوع
export const addMonths = (s, n) => { const x = D(s.slice(0, 7) + '-01'); x.setUTCMonth(x.getUTCMonth() + n); return iso(x) }
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export const dayName = (s) => `${DAYS[D(s).getUTCDay()]} ${ltr(s)}`

export function entries(d) {
  const nm = (list, id) => list.find((x) => x.id === id)?.name || '؟'
  const e = []
  d.sales.forEach((s) => e.push({ id: s.id, date: s.date, kind: 'بيع', text: `${nm(d.customers, s.customerId)} - ${s.pieces} قطعة`, inn: Number(s.paid) || 0, out: 0 }))
  d.fabrics.forEach((f) => e.push({ id: f.id, date: f.date, kind: 'قماش', text: `${nm(d.suppliers, f.supplierId)} - ${f.weight} كجم (إجمالي ${fmt(fabricTotal(f))})`, inn: 0, out: Number(f.paid) || 0 }))
  d.batches.forEach((b) => e.push({ id: b.id, date: b.date, kind: 'خياط', text: `${nm(d.tailors, b.tailorId)} - نهائي ${batchCalc(b, d).final} قطعة`, inn: 0, out: Number(b.paid) || 0 }))
  d.expenses.forEach((x) => e.push({ id: x.id, date: x.date, kind: 'مصروف', text: `${x.category || ''} ${x.note || ''}`, inn: 0, out: Number(x.amount) || 0 }))
  return e.filter((x) => x.date)
}

