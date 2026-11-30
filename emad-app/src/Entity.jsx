import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { uid, today } from './store'

function ItemsEditor({ value = [], onChange, options }) {
  const set = (i, patch) => onChange(value.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  return (
    <div className="space-y-2">
      {value.map((it, i) => (
        <div key={i} className="flex gap-2">
          <select className="inp" value={it.id || ''} onChange={(e) => set(i, { id: e.target.value })}>
            <option value="">اختر</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
          <input className="inp !w-24" type="number" inputMode="decimal" placeholder="العدد" value={it.qty ?? ''} onChange={(e) => set(i, { qty: e.target.value })} />
          <button type="button" className="btn2" onClick={() => onChange(value.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" className="btn2" onClick={() => onChange([...value, { id: '', qty: '' }])}>+ إضافة</button>
    </div>
  )
}

function Form({ cfg, data, item, onSave, onCancel }) {
  const [v, setV] = useState(() => {
    if (item) return item
    const init = { id: uid() }
    cfg.fields.forEach((f) => { if (f.type === 'date') init[f.k] = today() })
    return init
  })
  const refOptions = (f) =>
    f.ref ? data[f.ref].map((x) => ({ id: x.id, label: f.refLabel ? f.refLabel(x, data) : x.name })) : []
  const submit = (e) => {
    e.preventDefault()
    const out = { ...v }
    cfg.fields.forEach((f) => { if (f.type === 'number') out[f.k] = Number(out[f.k]) || 0 })
    onSave(out)
  }
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', esc)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', esc) }
  }, [onCancel])
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 bg-black/70" style={{ backdropFilter: 'blur(4px)' }} onClick={onCancel}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="card mscroll w-full max-w-lg overflow-y-auto p-5 space-y-3" style={{ maxHeight: 'calc(100dvh - 24px)' }}>
        <h3 className="gold text-lg font-bold">{item ? 'تعديل' : 'إضافة'} {cfg.single}</h3>
        {cfg.fields.map((f) => (
          <label key={f.k} className="block">
            <span className="muted text-sm">{f.label}</span>
            {f.type === 'select' ? (
              <select className="inp" required={f.required} value={v[f.k] || ''} onChange={(e) => setV({ ...v, [f.k]: e.target.value })}>
                <option value="">اختر</option>
                {(f.options ? f.options.map((o) => ({ id: o, label: o })) : refOptions(f)).map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            ) : f.type === 'items' ? (
              <ItemsEditor value={v[f.k]} onChange={(x) => setV({ ...v, [f.k]: x })} options={refOptions(f)} />
            ) : (
              <input
                className="inp"
                type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                inputMode={f.type === 'number' ? 'decimal' : undefined}
                step="any"
                required={f.required}
                value={v[f.k] ?? ''}
                onChange={(e) => setV({ ...v, [f.k]: e.target.value })}
              />
            )}
          </label>
        ))}
        <div className="flex gap-2 pt-3 sticky" style={{ bottom: -20, background: 'var(--card2)', paddingBottom: 20, marginBottom: -20 }}>
          <button className="btn flex-1" type="submit">تفضل بالحفظ</button>
          <button className="btn2" type="button" onClick={onCancel}>إلغاء</button>
        </div>
      </form>
    </div>,
    document.body,
  )
}

export default function Entity({ cfg, data, dispatch }) {
  const [editing, setEditing] = useState(null)
  const [q, setQ] = useState('')
  const rows = data[cfg.key]
    .filter((r) => !q || JSON.stringify(r).includes(q) || (cfg.title(r, data) || '').includes(q))
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))

  const openForm = (item) => {
    history.pushState({ ...history.state, modal: 1 }, '')
    setEditing(item)
  }
  const closeForm = useCallback(() => {
    if (history.state && history.state.modal) history.back()
    else setEditing(null)
  }, [])
  useEffect(() => {
    const h = () => { if (!history.state || !history.state.modal) setEditing(null) }
    window.addEventListener('popstate', h)
    return () => window.removeEventListener('popstate', h)
  }, [])
  const save = (item) => {
    dispatch({ type: 'save', coll: cfg.key, item, label: cfg.title(item, data) })
    closeForm()
  }
  const del = (r) => {
    if (confirm('هل حضرتك متأكد من الحذف؟')) dispatch({ type: 'remove', coll: cfg.key, id: r.id, label: cfg.title(r, data) })
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input className="inp" placeholder="بحث" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn whitespace-nowrap" onClick={() => openForm({})}>+ {cfg.single}</button>
      </div>
      {rows.length === 0 && <div className="card p-6 text-center muted">لا توجد بيانات بعد، تفضل بإضافة أول عملية</div>}
      {rows.map((r, idx) => (
        <div key={r.id} className="card p-4 rise" style={{ '--i': idx }}>
          <div className="flex justify-between gap-2">
            <div className="font-bold">{cfg.title(r, data)}</div>
            <div className="flex gap-2 shrink-0">
              <button className="btn2 !py-1" onClick={() => openForm(r)}>تعديل</button>
              <button className="btn2 !py-1" onClick={() => del(r)}>حذف</button>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {cfg.cols(r, data).map(([l, val, warn]) => (
              <div key={l} className="flex justify-between gap-2">
                <span className="muted">{l}</span>
                <span className={warn ? 'gold font-bold' : ''}>{val}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      {editing && <Form cfg={cfg} data={data} item={editing.id ? editing : null} onSave={save} onCancel={closeForm} />}
    </div>
  )
}
