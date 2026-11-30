import { useMemo, useState } from 'react'
import { ltr, fmt, totals } from './calc'
import { addDays, weekStart, addMonths, dayName, entries } from './period'
import { today } from './store'

const n = (v) => Number(v) || 0

function range(mode, a) {
  if (mode === 'day') return [a, a, dayName(a)]
  if (mode === 'week') { const s = weekStart(a), e = addDays(s, 6); return [s, e, `أسبوع من ${ltr(s)} إلى ${ltr(e)}`] }
  const m = a.slice(0, 7)
  return [m + '-01', m + '-31', `شهر ${ltr(m)}`]
}

const csvCell = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"'

export default function Report({ d }) {
  const [mode, setMode] = useState('day')
  const [anchor, setAnchor] = useState(today())
  const [from, to, title] = range(mode, anchor)

  const rows = useMemo(
    () => entries(d).filter((x) => x.date >= from && x.date <= to).sort((a, b) => a.date.localeCompare(b.date)),
    [d, from, to])
  const sum = (kind, f) => rows.filter((x) => x.kind === kind).reduce((s, x) => s + x[f], 0)
  const s = {
    income: sum('بيع', 'inn'), fabrics: sum('قماش', 'out'), tailors: sum('خياط', 'out'), expenses: sum('مصروف', 'out'),
    salesValue: d.sales.filter((x) => x.date >= from && x.date <= to).reduce((a, x) => a + n(x.pieces) * n(x.price), 0),
    pieces: d.sales.filter((x) => x.date >= from && x.date <= to).reduce((a, x) => a + n(x.pieces), 0),
  }
  s.out = s.fabrics + s.tailors + s.expenses
  s.net = s.income - s.out
  const t = totals(d)
  const summary = [
    ['إجمالي قيمة المبيعات', s.salesValue], ['عدد القطع المباعة', s.pieces], ['المقبوض من العملاء', s.income],
    ['المدفوع للقماش', s.fabrics], ['المدفوع للخياطين', s.tailors], ['المصاريف', s.expenses],
    ['إجمالي الخارج', s.out], ['صافي الفترة', s.net],
  ]
  const balances = [
    ['مستحق للموردين', t.toSuppliers], ['مستحق للخياطين', t.toTailors],
    ['مستحق على العملاء', t.fromCustomers], ['مخزون جاهز (قطعة)', t.stock],
  ]

  const step = (k) => setAnchor(mode === 'month' ? addMonths(anchor, k) : addDays(anchor, mode === 'week' ? 7 * k : k))

  const print = () => {
    const old = document.title
    document.title = `تقرير عماد خميس ${from}`
    window.print()
    setTimeout(() => { document.title = old }, 1000)
  }

  const exportCsv = () => {
    const lines = [
      ['تقرير', title.replace(/[\u2066\u2069\u2060]/g, '')], ['من', from], ['إلى', to], [],
      ['التاريخ', 'النوع', 'البيان', 'داخل', 'خارج'],
      ...rows.map((x) => [x.date, x.kind, x.text.replace(/[\u2066\u2069\u2060]/g, ''), x.inn || '', x.out || '']),
      [], ...summary, [], ['الأرصدة الحالية'], ...balances,
    ]
    const csv = '\ufeff' + lines.map((l) => l.map(csvCell).join(',')).join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `emad-report-${from}_${to === from ? '' : to}.csv`.replace('_.', '.')
    a.click()
  }

  return (
    <div className="space-y-3">
      <div className="no-print space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[['day', 'يومي'], ['week', 'أسبوعي'], ['month', 'شهري']].map(([k, l]) => (
            <button key={k} className={mode === k ? 'btn !px-2' : 'btn2'} onClick={() => setMode(k)}>{l}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button className="btn2" onClick={() => step(-1)}>→</button>
          <input className="inp text-center" type="date" value={anchor} onChange={(e) => e.target.value && setAnchor(e.target.value)} />
          <button className="btn2" onClick={() => step(1)}>←</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn" onClick={print}>طباعة / حفظ PDF</button>
          <button className="btn2" onClick={exportCsv}>تصدير Excel</button>
        </div>
      </div>

      <div className="paper" id="report-paper">
        <div className="paper-head">
          <img src="/logo.svg" alt="" width="54" height="54" />
          <div>
            <div className="paper-name">عماد خميس</div>
            <div>تقرير {mode === 'day' ? 'يومي' : mode === 'week' ? 'أسبوعي' : 'شهري'}</div>
            <div>{title}</div>
          </div>
        </div>
        <table>
          <tbody>
            {summary.map(([k, v], i) => (
              <tr key={k} className={i >= 6 ? 'strong' : ''}><td>{k}</td><td className="num">{fmt(v)}</td></tr>
            ))}
          </tbody>
        </table>
        <div className="paper-h">الحركات</div>
        {rows.length === 0 ? <div className="paper-empty">لا توجد حركات في هذه الفترة</div> : (
          <table>
            <thead><tr><th>التاريخ</th><th>البيان</th><th>داخل</th><th>خارج</th></tr></thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.kind + x.id}>
                  <td className="nw">{ltr(x.date)}</td><td><b>{x.kind}</b> {x.text}</td>
                  <td className="num">{x.inn ? fmt(x.inn) : ''}</td><td className="num">{x.out ? fmt(x.out) : ''}</td>
                </tr>
              ))}
              <tr className="strong"><td colSpan="2">الإجمالي</td><td className="num">{fmt(s.income)}</td><td className="num">{fmt(s.out)}</td></tr>
            </tbody>
          </table>
        )}
        <div className="paper-h">الأرصدة الحالية (حتى اليوم)</div>
        <table>
          <tbody>{balances.map(([k, v]) => <tr key={k}><td>{k}</td><td className="num">{fmt(v)}</td></tr>)}</tbody>
        </table>
        <div className="paper-foot">تم إصدار هذا التقرير بتاريخ {ltr(today())}</div>
      </div>
    </div>
  )
}
