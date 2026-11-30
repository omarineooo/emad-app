// الدخول بالبصمة أو الوجه (WebAuthn). يعمل كقفل للشاشة فقط، والرقم السري يبقى متاحاً دائماً.
const K = 'emad-bio-v1'
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n))
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)))
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

export const bioOn = () => !!localStorage.getItem(K)
export const bioOff = () => localStorage.removeItem(K)

export async function bioSupported() {
  try {
    return !!(window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()))
  } catch { return false }
}

export async function bioEnable() {
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: rnd(32),
      rp: { name: 'عماد خميس' },
      user: { id: rnd(16), name: 'emad', displayName: 'عماد خميس' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60000,
    },
  })
  if (!cred) throw new Error('cancel')
  localStorage.setItem(K, b64(cred.rawId))
}

export async function bioUnlock() {
  const id = localStorage.getItem(K)
  if (!id) throw new Error('off')
  const a = await navigator.credentials.get({
    publicKey: {
      challenge: rnd(32),
      allowCredentials: [{ type: 'public-key', id: unb64(id), transports: ['internal'] }],
      userVerification: 'required',
      timeout: 60000,
    },
  })
  if (!a) throw new Error('cancel')
}
