// واجهة النسخ الاحتياطي المشفّر. الخادم لا يرى إلا بيانات مشفّرة.
const MAX = 4 * 1024 * 1024
const HEX = /^[0-9a-f]{64}$/
const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
const sha = async (t) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('')
const same = (a, b) => a.length === b.length && a.split('').every((c, i) => c === b[i])

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (url.pathname !== '/api/backup') return json({ error: 'not found' }, 404)
    const id = req.headers.get('x-id') || ''
    const token = req.headers.get('x-token') || ''
    if (!HEX.test(id) || !HEX.test(token)) return json({ error: 'bad request' }, 400)
    const key = 'b:' + id
    const th = await sha(token)
    const raw = await env.BACKUP.get(key)
    const cur = raw ? JSON.parse(raw) : null
    if (cur && !same(cur.th, th)) return json({ error: 'denied' }, 403)

    if (req.method === 'GET') {
      if (!cur) return json({ error: 'empty' }, 404)
      const which = url.searchParams.get('v') === 'prev' ? cur.prev : cur
      if (!which) return json({ error: 'empty' }, 404)
      return json({ iv: which.iv, data: which.data, ts: which.ts, hasPrev: !!cur.prev })
    }
    if (req.method === 'PUT') {
      const text = await req.text()
      if (text.length > MAX) return json({ error: 'too large' }, 413)
      let b
      try { b = JSON.parse(text) } catch { return json({ error: 'bad body' }, 400) }
      if (typeof b.iv !== 'string' || typeof b.data !== 'string') return json({ error: 'bad body' }, 400)
      const next = { th, iv: b.iv, data: b.data, ts: Date.now() }
      if (cur) next.prev = { iv: cur.iv, data: cur.data, ts: cur.ts }
      await env.BACKUP.put(key, JSON.stringify(next))
      return json({ ok: true, ts: next.ts })
    }
    return json({ error: 'method' }, 405)
  },
}
