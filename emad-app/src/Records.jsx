import { useMemo, useState } from 'react'
import { ltr, fmt } from './calc'
import { addDays, weekStart, addMonths, dayName, entries } from './period'
import { today } from './store'

export default function Records({ d }) {
  const [mode, setMode] = useState('day')
  const [anchor, setAnchor] = useState(today())

  const [from, to, title] = useMemo(() => {
    if (mode === 'day') return [anchor, anchor, dayName(anchor)]
    if (mode === 'week') { const a = weekStart(anchor); return [a, addDays(a, 6), `أسبوع ${ltr(a)} إلى ${ltr(addDays(a, 6))}`] }
    if (mode === 'month') { const m = anchor.slice(0, 7); return [m + '-01', m + '-31', `شهر ${ltr(m)}`] }
    return ['0000-00-00', '9999-99-99', 'من أول يوم']
  }, [mode, anchor])

  const all = useMemo(() => entries(d), [d])
  const rows = all.filter((x) => x.date >= from && x.date <= to).sort((a, b) => b.date.localeCompare(a.date))
  const inn = rows.reduce((s, x) => s + x.inn, 0)
  const out = rows.reduce((s, x) => s + x.out, 0)
  const groups = rows.reduce((m, x) => ((m[x.date] ||= []).push(x), m), {})

  const step = (n) => {
    if (mode === 'day') setAnchor(addDays(anchor, n))
    else if (mode === 'week') setAnchor(addDays(anchor, 7 * n))
    else if (mode === 'month') setAnchor(addMonths(anchor, n))
  }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {[['day', 'يوم'], ['week', 'أسبوع'], ['month', 'شهر'], ['all', 'الكل']].map(([k, l]) => (
          <button key={k} className={mode === k ? 'btn !px-2' : 'btn2'} onClick={() => setMode(k)}>{l}</button>
        ))}
      </div>
      {mode !== 'all' && (
        <div className="flex items-center gap-2">
          <button className="btn2" onClick={() => step(-1)}>→</button>
          <input className="inp text-center" type="date" value={anchor} onChange={(e) => e.target.value && setAnchor(e.target.value)} />
          <button className="btn2" onClick={() => step(1)}>←</button>
        </div>
      )}
      <div className="gold font-bold text-center">{title}</div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="card p-3"><div className="muted text-xs">داخل</div><div className="font-bold text-green-400">{fmt(inn)}</div></div>
        <div className="card p-3"><div className="muted text-xs">خارج</div><div className="font-bold text-red-400">{fmt(out)}</div></div>
        <div className="card p-3"><div className="muted text-xs">صافي</div><div className="font-bold gold">{fmt(inn - out)}</div></div>
      </div>
      {rows.length === 0 && <div className="card p-6 text-center muted">لا توجد حركات في هذه الفترة</div>}
      {Object.entries(groups).map(([date, list], idx) => (
        <div key={date} className="card p-3 space-y-2 rise" style={{ '--i': idx }}>
          <div className="flex justify-between text-sm">
            <span className="gold font-bold">{dayName(date)}</span>
            <span className="muted">صافي {fmt(list.reduce((s, x) => s + x.inn - x.out, 0))}</span>
          </div>
          {list.map((x) => (
            <div key={x.kind + x.id} className="flex justify-between gap-2 text-sm">
              <span><b>{x.kind}</b> {x.text}</span>
              <span className={x.inn ? 'text-green-400' : 'text-red-400'}>{x.inn ? '+' + fmt(x.inn) : '−' + fmt(x.out)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
