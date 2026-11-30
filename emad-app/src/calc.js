const n = (v) => Number(v) || 0
const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0)

export const money = (v) => Math.round(n(v) * 100) / 100
export const ltr = (s) => '\u2066' + String(s).replace(/(\d)-(\d)/g, '$1-\u2060$2') + '\u2069'
export const fmt = (v) => ltr(money(v).toLocaleString('en-US'))

export const fabricTotal = (f) => n(f.weight) * n(f.price)
export const fabricLabel = (f, d) => {
  const s = d.suppliers.find((x) => x.id === f.supplierId)
  return `${ltr(f.date)} - ${f.type || 'قماش'} - ${s ? s.name : '؟'}`
}

export function batchCalc(b, d) {
  const fab = d.fabrics.find((x) => x.id === b.fabricId)
  const fabricCost = n(b.weight) * (fab ? n(fab.price) : 0)
  const wage = n(b.pieces) * n(b.rate)
  const acc = sum(b.items || [], (it) => {
    const a = d.accessories.find((x) => x.id === it.id)
    return n(it.qty) * (a ? n(a.unitCost) : 0)
  })
  const total = fabricCost + wage + acc
  const final = n(b.finalPieces)
  return { fabricCost, wage, acc, total, final, waste: n(b.pieces) - final, unit: final ? total / final : 0 }
}

export const fabricLeft = (f, d) =>
  n(f.weight) - sum(d.batches.filter((b) => b.fabricId === f.id), (b) => n(b.weight))

export const accessoryLeft = (a, d) =>
  n(a.qty) -
  sum(d.batches, (b) => sum((b.items || []).filter((it) => it.id === a.id), (it) => n(it.qty)))

export const supplierDue = (s, d) =>
  sum(d.fabrics.filter((f) => f.supplierId === s.id), (f) => fabricTotal(f) - n(f.paid))

export const tailorDue = (t, d) =>
  sum(d.batches.filter((b) => b.tailorId === t.id), (b) => batchCalc(b, d).wage - n(b.paid))

export const customerDue = (c, d) =>
  sum(d.sales.filter((s) => s.customerId === c.id), (s) => n(s.pieces) * n(s.price) - n(s.paid))

export const finishedStock = (d) =>
  sum(d.batches, (b) => n(b.finalPieces)) - sum(d.sales, (s) => n(s.pieces))

export function totals(d) {
  const salesTotal = sum(d.sales, (s) => n(s.pieces) * n(s.price))
  const income = sum(d.sales, (s) => n(s.paid))
  const out = {
    fabrics: sum(d.fabrics, (f) => n(f.paid)),
    tailors: sum(d.batches, (b) => n(b.paid)),
    expenses: sum(d.expenses, (e) => n(e.amount)),
  }
  const outTotal = out.fabrics + out.tailors + out.expenses
  return {
    salesTotal, income, out, outTotal, net: income - outTotal,
    toSuppliers: sum(d.suppliers, (s) => supplierDue(s, d)),
    toTailors: sum(d.tailors, (t) => tailorDue(t, d)),
    fromCustomers: sum(d.customers, (c) => customerDue(c, d)),
    stock: finishedStock(d),
  }
}

export function monthly(d) {
  const m = {}
  const g = (k) => (m[k] ||= { income: 0, out: 0, pieces: 0 })
  d.sales.forEach((s) => { const x = g((s.date || '').slice(0, 7)); x.income += n(s.paid); x.pieces += n(s.pieces) })
  d.fabrics.forEach((f) => { g((f.date || '').slice(0, 7)).out += n(f.paid) })
  d.batches.forEach((b) => { g((b.date || '').slice(0, 7)).out += n(b.paid) })
  d.expenses.forEach((e) => { g((e.date || '').slice(0, 7)).out += n(e.amount) })
  return Object.entries(m).sort((a, b) => b[0].localeCompare(a[0]))
}
