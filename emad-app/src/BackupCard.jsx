import { useEffect, useState } from 'react'
import { derive, getCreds, setCreds, clearCreds, push, pull, check } from './backup'

const MSG = {
  offline: 'تعذّر الاتصال بالإنترنت. برجاء المحاولة مرة أخرى.',
  denied: 'عذراً، كلمة المرور غير مطابقة لهذه النسخة.',
  empty: 'لا توجد نسخة محفوظة بهذه الكلمة بعد.',
  decrypt: 'عذراً، تعذّر فك التشفير. تأكد من كلمة المرور.',
  server: 'حدث خطأ في الخادم. برجاء المحاولة لاحقاً.',
}
const say = (e) => MSG[e.message] || MSG.server
const stamp = (t) => new Date(t).toLocaleString('ar-EG')
const hasData = (d) => Object.entries(d).some(([k, v]) => k !== 'audit' && Array.isArray(v) && v.length)

export function useAutoBackup(d) {
  useEffect(() => {
    const c = getCreds()
    if (!c || !c.auto || !hasData(d)) return
    const t = setTimeout(() => {
      push(c, d).then((ts) => setCreds({ ...getCreds(), last: ts })).catch(() => {})
    }, 20000)
    return () => clearTimeout(t)
  }, [d])
}

export default function BackupCard({ d, dispatch }) {
  const [c, setC] = useState(getCreds)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const save = (n) => { setCreds(n); setC(n) }
  const run = async (f) => {
    setBusy(true); setNote('')
    try { await f() } catch (e) { setNote(say(e)) }
    setBusy(false)
  }

  const connect = () => run(async () => {
    const p = prompt('تفضل بكتابة كلمة مرور النسخة الاحتياطية (8 أحرف على الأقل). احتفظ بها جيداً، لا يمكن استرجاع البيانات بدونها.')
    if (!p) return
    if (p.length < 8) { setNote('كلمة المرور قصيرة، يلزم 8 أحرف على الأقل.'); return }
    const n = await derive(p)
    await check(n)
    save(n)
    setNote('تم الربط بنجاح.')
  })

  const backup = () => run(async () => {
    const ts = await push(c, d)
    save({ ...c, last: ts })
    setNote('تم حفظ النسخة بنجاح.')
  })

  const restore = (prev) => run(async () => {
    const r = await pull(c, prev)
    if (!confirm(`سيتم استبدال كل البيانات الحالية بنسخة بتاريخ ${stamp(r.ts)}. هل حضرتك متأكد؟`)) return
    dispatch({ type: 'replace', data: r.data })
    setNote('تم استرجاع النسخة بنجاح.')
  })

  const disconnect = () => {
    if (confirm('سيتم فصل هذا الجهاز عن النسخة الاحتياطية. النسخة المحفوظة تبقى كما هي. هل حضرتك متأكد؟')) { clearCreds(); setC(null); setNote('') }
  }

  return (
    <div className="card p-4 space-y-2">
      <div className="gold font-bold">النسخة الاحتياطية الأونلاين (مشفّرة)</div>
      <p className="muted text-sm">البيانات تُشفّر على جهاز حضرتك قبل الرفع، ولا يستطيع أحد قراءتها بدون كلمة المرور، ولا حتى الخادم.</p>
      {!c ? (
        <button className="btn w-full" disabled={busy} onClick={connect}>تفعيل النسخة الأونلاين</button>
      ) : (
        <>
          <div className="muted text-sm">آخر نسخة من هذا الجهاز: {c.last ? stamp(c.last) : 'لم تتم بعد'}</div>
          <button className="btn w-full" disabled={busy} onClick={backup}>حفظ نسخة الآن</button>
          <button className="btn2 w-full" disabled={busy} onClick={() => restore(false)}>استرجاع آخر نسخة</button>
          <button className="btn2 w-full" disabled={busy} onClick={() => restore(true)}>استرجاع النسخة التي قبلها</button>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!c.auto} onChange={(e) => save({ ...c, auto: e.target.checked })} />
            نسخ تلقائي بعد كل تعديل
          </label>
          <button className="btn2 w-full" onClick={disconnect}>فصل هذا الجهاز</button>
        </>
      )}
      {!c && <button className="btn2 w-full" disabled={busy} onClick={() => run(async () => {
        const p = prompt('تفضل بكتابة كلمة مرور النسخة الاحتياطية الموجودة مسبقاً')
        if (!p) return
        const n = await derive(p)
        await pull(n)
        save(n)
        setNote('تم الربط. يمكنك الآن استرجاع النسخة.')
      })}>ربط بنسخة موجودة</button>}
      {busy && <div className="muted text-sm">برجاء الانتظار...</div>}
      {note && <div className="text-sm gold">{note}</div>}
    </div>
  )
}
