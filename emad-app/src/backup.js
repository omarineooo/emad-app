// تشفير في الجهاز نفسه (AES-GCM). الخادم لا يستلم كلمة المرور ولا البيانات الواضحة.
const SK = 'emad-backup-v1'
const enc = new TextEncoder()
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)))
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const hex = (u) => [...new Uint8Array(u)].map((b) => b.toString(16).padStart(2, '0')).join('')
const sha = async (u) => crypto.subtle.digest('SHA-256', u)

export const getCreds = () => { try { return JSON.parse(localStorage.getItem(SK)) } catch { return null } }
export const setCreds = (c) => localStorage.setItem(SK, JSON.stringify(c))
export const clearCreds = () => localStorage.removeItem(SK)

export async function derive(pass) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits'])
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('emad-app-backup-v1'), iterations: 300000 }, base, 512))
  const k = bits.slice(0, 32), a = bits.slice(32)
  const tag = (t) => sha(new Uint8Array([...a, ...enc.encode(t)]))
  return { key: b64(k), id: hex(await tag('id')), token: hex(await tag('token')), auto: false, last: 0 }
}

const aesKey = (c) => crypto.subtle.importKey('raw', unb64(c.key), 'AES-GCM', false, ['encrypt', 'decrypt'])
const hdr = (c) => ({ 'x-id': c.id, 'x-token': c.token })

async function call(c, method, body, q = '') {
  let r
  try {
    r = await fetch('/api/backup' + q, { method, headers: { ...hdr(c), 'content-type': 'application/json' }, body })
  } catch { throw new Error('offline') }
  if (r.status === 403) throw new Error('denied')
  if (r.status === 404) throw new Error('empty')
  if (!r.ok) throw new Error('server')
  return r.json()
}

export async function push(c, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(c), enc.encode(JSON.stringify(data)))
  const r = await call(c, 'PUT', JSON.stringify({ iv: b64(iv), data: b64(ct) }))
  return r.ts
}

export async function pull(c, prev) {
  const r = await call(c, 'GET', undefined, prev ? '?v=prev' : '')
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(r.iv) }, await aesKey(c), unb64(r.data))
    return { data: JSON.parse(new TextDecoder().decode(pt)), ts: r.ts, hasPrev: r.hasPrev }
  } catch { throw new Error('decrypt') }
}

export async function check(c) {
  try { await call(c, 'GET'); return true } catch (e) { if (e.message === 'empty') return true; throw e }
}
