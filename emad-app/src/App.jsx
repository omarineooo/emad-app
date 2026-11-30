import { useCallback, useEffect, useState } from 'react'
import { useStore } from './store'
import { totals, monthly, fmt, ltr, batchCalc } from './calc'
import { CONFIGS, NAV } from './config'
import Entity from './Entity'
import Records from './Records'
import Report from './Report'
import { bioOn, bioOff, bioSupported, bioEnable, bioUnlock } from './bio'
import BackupCard, { useAutoBackup } from './BackupCard'

const PIN_KEY = 'emad-pin-v1'
const hash = async (s) => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('emad:' + s))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}

function Logo({ size = 64 }) {
  return <img src="/logo.svg" width={size} height={size} alt="" className="mx-auto rounded-2xl" />
}

function Lock({ onOpen }) {
  const stored = localStorage.getItem(PIN_KEY)
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [err, setErr] = useState('')
  const [bio] = useState(() => stored && bioOn())
  const useBio = async () => {
    try { await bioUnlock(); onOpen() } catch { setErr('لم يتم التحقق بالبصمة، تفضل بإدخال الرقم السري') }
  }
  const submit = async (e) => {
    e.preventDefault()
    if (!stored) {
      if (pin.length < 4) return setErr('من فضلك اختر رقماً سرياً من 4 أرقام على الأقل')
      if (pin !== pin2) return setErr('الرقمان غير متطابقين، من فضلك أعد المحاولة')
      localStorage.setItem(PIN_KEY, await hash(pin))
      onOpen()
    } else if ((await hash(pin)) === stored) onOpen()
    else { setErr('الرقم السري غير صحيح، من فضلك حاول مرة أخرى'); setPin('') }
  }
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={submit} className="card p-6 w-full max-w-sm space-y-4 text-center">
        <Logo size={88} />
        <h1 className="goldtext text-4xl name">عماد خميس</h1>
        <p className="muted text-sm">{stored ? 'أهلاً بحضرتك يا أستاذ عماد، تفضل بإدخال الرقم السري' : 'أهلاً بحضرتك يا أستاذ عماد، تفضل باختيار رقم سري لحضرتك'}</p>
        <input className="inp text-center tracking-widest" type="password" inputMode="numeric" autoFocus value={pin} onChange={(e) => setPin(e.target.value)} />
        {!stored && <input className="inp text-center tracking-widest" type="password" inputMode="numeric" placeholder="تفضل بإعادة كتابته" value={pin2} onChange={(e) => setPin2(e.target.value)} />}
        {err && <div className="text-red-400 text-sm">{err}</div>}
        <button className="btn w-full" type="submit">{stored ? 'تفضل بالدخول' : 'حفظ وتفضل بالدخول'}</button>
        {bio && <button className="btn2 w-full" type="button" onClick={useBio}>الدخول بالبصمة أو الوجه</button>}
      </form>
    </div>
  )
}

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'صباح الخير' : h < 18 ? 'مساء الخير' : 'مساء النور' }

function Welcome({ onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2600); return () => clearTimeout(t) }, [onDone])
  return (
    <div className="welcome" onClick={onDone}>
      <img src="/logo.svg" width="96" height="96" alt="" className="rounded-3xl wlogo" />
      <div className="goldtext text-4xl wtext name" style={{ '--d': '.5s' }}>أهلاً بحضرتك</div>
      <div className="goldtext text-3xl wtext name" style={{ '--d': '.9s' }}>يا أستاذ عماد خميس</div>
      <div className="muted text-sm wtext" style={{ '--d': '1.4s' }}>تفضل، كل أعمالك في مكان واحد</div>
    </div>
  )
}

function Count({ v }) {
  const [x, setX] = useState(0)
  useEffect(() => {
    let raf
    const t0 = performance.now()
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 1200)
      setX(v * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [v])
  return <>{fmt(Math.round(x))}</>
}

const Ico = ({ d }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
)
const ICONS = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  records: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',
  batches: 'M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4',
  sales: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
}

const Stat = ({ label, value, accent, i = 0 }) => (
  <div className="card p-4 rise" style={{ '--i': i }}>
    <div className="muted text-xs">{label}</div>
    <div className={`text-xl font-bold mt-1 ${accent || ''}`}>{value}</div>
  </div>
)

function Home({ d, go }) {
  const t = totals(d)
  return (
    <div className="space-y-4">
      <div className="card shine p-6 text-center rise">
        <div className="goldtext text-2xl name">{greet()} يا أستاذ عماد</div>
        <div className="muted text-sm mt-1">أهلاً بحضرتك، تفضل بمتابعة أعمالك</div>
        <div className="hair my-3" />
        <div className="muted text-xs">صافي الأرباح</div>
        <div className="goldtext text-4xl font-bold mt-1" dir="ltr"><Count v={t.net} /> <span className="text-lg">EGP</span></div>
        <div className="flex justify-center gap-6 mt-4 text-sm">
          <span className="text-green-400">▲ <Count v={t.income} /> داخل</span>
          <span className="text-red-400">▼ <Count v={t.outTotal} /> خارج</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat i={1} label="الداخل (مقبوض)" value={<Count v={t.income} />} accent="text-green-400" />
        <Stat i={2} label="الخارج (مدفوع)" value={<Count v={t.outTotal} />} accent="text-red-400" />
        <Stat i={3} label="مخزون جاهز (قطعة)" value={<Count v={t.stock} />} />
        <Stat i={4} label="عليك للموردين" value={<Count v={t.toSuppliers} />} />
        <Stat i={5} label="عليك للخياطين" value={<Count v={t.toTailors} />} />
        <Stat i={6} label="لك عند العملاء" value={<Count v={t.fromCustomers} />} />
        <div className="col-span-2"><Stat i={7} label="إجمالي المبيعات" value={<Count v={t.salesTotal} />} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[['fabrics', '+ توريد قماش'], ['batches', '+ دفعة خياط'], ['sales', '+ بيع'], ['expenses', '+ مصروف']].map(([k, l]) => (
          <button key={k} className="btn2 !py-3" onClick={() => go(k)}>{l}</button>
        ))}
      </div>
    </div>
  )
}

function Reports({ d }) {
  const t = totals(d)
  const months = monthly(d)
  return (
    <div className="space-y-4">
      <Report d={d} />
      <h3 className="gold font-bold pt-2">حسب الشهر</h3>
      {months.length === 0 && <div className="card p-6 text-center muted">لا توجد بيانات بعد، تفضل بإضافة أول عملية</div>}
      {months.map(([m, x]) => (
        <div key={m} className="card p-4 grid grid-cols-2 gap-1 text-sm">
          <div className="font-bold col-span-2">{m ? ltr(m) : 'بدون تاريخ'}</div>
          <span className="muted">داخل</span><span>{fmt(x.income)}</span>
          <span className="muted">خارج</span><span>{fmt(x.out)}</span>
          <span className="muted">صافي</span><span className="gold font-bold">{fmt(x.income - x.out)}</span>
          <span className="muted">قطع مباعة</span><span>{fmt(x.pieces)}</span>
        </div>
      ))}
      <h3 className="gold font-bold">تفاصيل الخارج</h3>
      <div className="card p-4 text-sm grid grid-cols-2 gap-1">
        <span className="muted">قماش</span><span>{fmt(t.out.fabrics)}</span>
        <span className="muted">خياطين</span><span>{fmt(t.out.tailors)}</span>
        <span className="muted">مصاريف</span><span>{fmt(t.out.expenses)}</span>
      </div>
      <h3 className="gold font-bold">تكلفة القطعة لكل دفعة</h3>
      {d.batches.map((b) => {
        const c = batchCalc(b, d)
        return (
          <div key={b.id} className="card p-3 text-sm flex justify-between">
            <span>{d.tailors.find((x) => x.id === b.tailorId)?.name || '؟'} - {ltr(b.date || '')}</span>
            <span className="gold font-bold">{fmt(c.unit)} / قطعة (هالك {c.waste})</span>
          </div>
        )
      })}
    </div>
  )
}

function Audit({ d }) {
  return (
    <div className="space-y-2">
      <h3 className="gold font-bold">سجل التعديلات</h3>
      {d.audit.length === 0 && <div className="card p-6 text-center muted">لا توجد تعديلات بعد</div>}
      {d.audit.map((a) => (
        <div key={a.id} className="card p-3 text-sm flex justify-between gap-2">
          <span>{a.action}: {CONFIGS[a.coll]?.single || ''} {a.label}</span>
          <span className="muted whitespace-nowrap">{ltr(new Date(a.at).toLocaleString('en-GB'))}</span>
        </div>
      ))}
    </div>
  )
}

function Settings({ d, dispatch, lock }) {
  const exportData = () => {
    const blob = new Blob([JSON.stringify(d)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `emad-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }
  const importData = (e) => {
    const f = e.target.files[0]
    if (!f) return
    f.text().then((txt) => {
      try {
        if (confirm('سيتم استبدال كل البيانات الحالية. هل حضرتك متأكد؟')) dispatch({ type: 'replace', data: JSON.parse(txt) })
      } catch { alert('عذراً، الملف غير صالح') }
    })
  }
  const [bioSup, setBioSup] = useState(false)
  const [bioState, setBioState] = useState(bioOn())
  const [bioNote, setBioNote] = useState('')
  useEffect(() => { bioSupported().then(setBioSup) }, [])
  const toggleBio = async () => {
    setBioNote('')
    if (bioState) { bioOff(); setBioState(false); setBioNote('تم إيقاف الدخول بالبصمة.'); return }
    try { await bioEnable(); setBioState(true); setBioNote('تم تفعيل الدخول بالبصمة. الرقم السري يبقى متاحاً دائماً.') } catch { setBioNote('لم يتم التفعيل. تأكد من وجود بصمة أو قفل شاشة على الجهاز.') }
  }
  const changePin = async () => {
    const p = prompt('تفضل بكتابة الرقم السري الجديد (4 أرقام على الأقل)')
    if (p && p.length >= 4) { localStorage.setItem(PIN_KEY, await hash(p)); alert('تم تغيير الرقم السري بنجاح') }
  }
  return (
    <div className="space-y-3">
      <BackupCard d={d} dispatch={dispatch} />
      <div className="card p-4 space-y-2">
        <div className="gold font-bold">نسخة احتياطية على الجهاز</div>
        <p className="muted text-sm">بيانات حضرتك محفوظة على هذا الجهاز. ننصح بحفظ نسخة ملف بشكل دوري أيضاً.</p>
        <button className="btn w-full" onClick={exportData}>تفضل بتنزيل نسخة</button>
        <label className="btn2 block text-center cursor-pointer">استرجاع نسخة<input type="file" accept=".json" hidden onChange={importData} /></label>
      </div>
      <div className="card p-4 text-sm muted">
        الحركة والتأثيرات: {window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'النظام يطلب تقليل الحركة (تعمل بشكل مخفف)' : 'مفعّلة'}
      </div>
      <div className="card p-4 space-y-2">
        <button className="btn2 w-full" onClick={changePin}>تغيير الرقم السري</button>
        {bioSup ? <button className="btn2 w-full" onClick={toggleBio}>{bioState ? 'إيقاف الدخول بالبصمة أو الوجه' : 'تفعيل الدخول بالبصمة أو الوجه'}</button> : <div className="muted text-xs">الدخول بالبصمة غير متاح على هذا المتصفح أو الجهاز.</div>}
        {bioNote && <div className="text-sm gold">{bioNote}</div>}
        {bioSup && <div className="muted text-xs">البصمة وسيلة دخول مريحة فقط، وبيانات التطبيق لا تتشفر بها. الرقم السري يبقى كما هو.</div>}
        <button className="btn2 w-full" onClick={lock}>قفل التطبيق</button>
      </div>
      <Audit d={d} />
    </div>
  )
}

export default function App() {
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('emad-theme') || 'dark')
  const [page, setPage] = useState('home')
  const [menu, setMenu] = useState(false)
  const [welcome, setWelcome] = useState(true)
  const doneWelcome = useCallback(() => setWelcome(false), [])
  const [d, dispatch] = useStore()
  useAutoBackup(d)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('emad-theme', theme)
  }, [theme])

  useEffect(() => {
    history.replaceState({ page }, '')
    const onPop = (e) => {
      const st = e.state || { page: 'home' }
      setPage(st.page || 'home')
      setMenu(!!st.menu)
      window.scrollTo(0, 0)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!open) return <Lock onOpen={() => setOpen(true)} />


  const go = (p) => {
    if (menu) history.replaceState({ page: p }, '')
    else if (p !== page) history.pushState({ page: p }, '')
    setPage(p)
    setMenu(false)
    window.scrollTo(0, 0)
  }
  const toggleMenu = () => {
    if (menu) history.back()
    else {
      history.pushState({ page, menu: 1 }, '')
      setMenu(true)
    }
  }
  const label = NAV.find((x) => x[0] === page)?.[1]
  return (
    <div className="max-w-2xl mx-auto pb-24">
      {welcome && <Welcome onDone={doneWelcome} />}
      <div className="bg"><div className="dots" /><div className="orb o1" /><div className="orb o2" /><div className="orb o3" /></div>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 px-4 py-3" style={{ background: 'color-mix(in srgb, var(--bg) 85%, transparent)', backdropFilter: 'blur(14px)' }}>
        <img src="/logo.svg" width="40" height="40" alt="" className="rounded-xl float" />
        <div className="text-center leading-tight">
          <div className="goldtext text-xl name">عماد خميس</div>
          <div className="muted text-xs">{label}</div>
        </div>
        <button className="btn2 !px-3" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? '☀' : '☾'}</button>
      </header>
      <div className="hair" />
      {menu && (
        <nav className="card m-3 p-2 grid grid-cols-2 gap-2">
          {NAV.map(([k, l]) => (
            <button key={k} className={page === k ? 'btn' : 'btn2'} onClick={() => go(k)}>{l}</button>
          ))}
        </nav>
      )}
      {!welcome && (
      <main key={page} className="p-3 page">
          {page === 'home' && <Home d={d} go={go} />}
          {CONFIGS[page] && <Entity key={page} cfg={CONFIGS[page]} data={d} dispatch={dispatch} />}
          {page === 'records' && <Records d={d} />}
          {page === 'reports' && <Reports d={d} />}
          {page === 'settings' && <Settings d={d} dispatch={dispatch} lock={() => setOpen(false)} />}
        </main>
      )}
      <nav className="tabbar grid grid-cols-5">
        {[['home', 'الرئيسية'], ['records', 'السجلات'], ['batches', 'الإنتاج'], ['sales', 'المبيعات']].map(([k, l]) => (
          <button key={k} className={'tab ' + (page === k ? 'on' : '')} onClick={() => go(k)}><Ico d={ICONS[k]} />{l}</button>
        ))}
        <button className={'tab ' + (menu ? 'on' : '')} onClick={toggleMenu}><Ico d={ICONS.more} />المزيد</button>
      </nav>
    </div>
  )
}
