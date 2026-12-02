// Phone-bound activation.
//
// How it works: the seller runs `node tools/gen-code.mjs 01012345678` and gets a
// 10-character code. The code is a truncated HMAC-SHA-256 of the normalised phone
// number, so it only unlocks that one number. The app re-derives it and compares.
//
// Honest limits (read this before selling):
//  * The secret lives inside the shipped JS (obfuscated, not encrypted). A patient
//    attacker can extract it and mint codes. This is a strong deterrent, not DRM.
//  * Offline verification can never be stronger than that. Put `VERIFY_URL` below
//    to a small server endpoint later and the app will ask it first.
import { appSecret } from './activation-key';
import { hmacSha256, base32, utf8 } from './sha256';

const ACT_LS = 'an-activation.v1';
const DEV_LS = 'an-device.v1';
const TRY_LS = 'an-tries.v1';
const CODE_LEN = 10;

/** Optional server check. Leave empty to stay fully offline. */
export const VERIFY_URL = 'https://asas-walaab-verify.akramali86na.workers.dev';

export type Activation = { phone: string; code: string; device: string; at: string };

const AR = '٠١٢٣٤٥٦٧٨٩';

/** Accepts Egyptian (010/011/012/015) and international numbers (8-15 digits, with or without +/00, Arabic-Indic digits). */
export function normalizePhone(input: string): string | null {
  let s = (input || '')
    .replace(/[٠-٩]/g, (c) => String(AR.indexOf(c)))
    .replace(/[^\d]/g, '');
  if (s.startsWith('00')) s = s.slice(2);
  if (s.startsWith('20') && s.length === 12 && /^201[0125]\d{8}$/.test(s)) s = '0' + s.slice(2);
  if (s.length === 10 && /^1[0125]\d{8}$/.test(s)) s = '0' + s;
  if (/^01[0125]\d{8}$/.test(s)) return s;
  if (/^\d{8,15}$/.test(s)) return s;
  return null;
}

export function formatCode(raw: string): string {
  const s = (raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (s.length !== CODE_LEN) return s;
  return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8, 10);
}

export function codeFor(phone: string): string {
  const mac = hmacSha256(utf8(appSecret()), utf8('asboo-v1|' + phone));
  return formatCode(base32(mac, CODE_LEN));
}

function sameCode(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function verifyCode(phone: string, codeInput: string): boolean {
  if (!phone) return false;
  const code = formatCode(codeInput);
  if (code.length !== CODE_LEN + 2) return false;
  return sameCode(codeFor(phone), code);
}

/* ---------- device identity ---------- */
function randomId(): string {
  try {
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  } catch {
    return Math.random().toString(16).slice(2) + Date.now().toString(16);
  }
}

export function deviceId(): string {
  try {
    let id = localStorage.getItem(DEV_LS);
    if (!id) { id = randomId(); localStorage.setItem(DEV_LS, id); }
    return id;
  } catch { return 'no-storage'; }
}

/* ---------- persistence ---------- */
export function loadActivation(): Activation | null {
  try {
    const raw = localStorage.getItem(ACT_LS);
    if (!raw) return null;
    const a = JSON.parse(raw) as Activation;
    if (!a || !a.phone || !a.code) return null;
    // binding: the record is only valid on the device that created it
    if (a.device !== deviceId()) { localStorage.removeItem(ACT_LS); return null; }
    if (!verifyCode(a.phone, a.code)) { localStorage.removeItem(ACT_LS); return null; }
    return a;
  } catch { return null; }
}

export function saveActivation(phone: string, code: string): Activation {
  const a: Activation = { phone, code: formatCode(code), device: deviceId(), at: new Date().toISOString() };
  try { localStorage.setItem(ACT_LS, JSON.stringify(a)); } catch { /* ignore */ }
  return a;
}

export function clearActivation() {
  try { localStorage.removeItem(ACT_LS); } catch { /* ignore */ }
}

export const maskedPhone = (p: string) => (p.length >= 7 ? p.slice(0, 3) + '••••' + p.slice(-3) : p);

/* ---------- brute-force throttling ---------- */
type Tries = { n: number; until: number };
function readTries(): Tries {
  try { return JSON.parse(localStorage.getItem(TRY_LS) || '') as Tries; } catch { return { n: 0, until: 0 }; }
}
export function lockRemaining(): number {
  const t = readTries();
  return Math.max(0, Math.ceil((t.until - Date.now()) / 1000));
}
export function noteAttempt(ok: boolean) {
  try {
    if (ok) { localStorage.removeItem(TRY_LS); return; }
    const t = readTries();
    const n = (t.n || 0) + 1;
    const until = n >= 5 ? Date.now() + 60_000 : 0;
    localStorage.setItem(TRY_LS, JSON.stringify({ n: until ? 0 : n, until }));
  } catch { /* ignore */ }
}

/* ---------- activation entry point ---------- */
export type ActivateResult = { ok: boolean; activation?: Activation; error?: string };

export async function activate(phoneInput: string, codeInput: string): Promise<ActivateResult> {
  const wait = lockRemaining();
  if (wait > 0) return { ok: false, error: `محاولات كثيرة. انتظر ${wait} ثانية وحاول تاني.` };
  const phone = normalizePhone(phoneInput);
  if (!phone) return { ok: false, error: 'رقم الموبايل غير صحيح. أدخل رقمك الصحيح (مثال: 010xxxxxxxx أو +9665xxxxxxxx).' };
  const normalized = formatCode(codeInput);
  if (normalized.length !== CODE_LEN + 2) return { ok: false, error: 'الكود لازم يكون ١٠ حروف/أرقام (مثال: A1B2-C3D4-EF).' };

  if (VERIFY_URL) {
    try {
      const r = await fetch(VERIFY_URL, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phone, code: normalized, device: deviceId() }),
      });
      const j = await r.json();
      if (!j || j.valid !== true) {
        noteAttempt(false);
        const msg = j?.reason === 'used_on_another_device'
          ? 'هذا الكود مستخدم بالفعل على هاتف آخر. تواصل مع الدعم.'
          : 'الكود غير صحيح أو منتهي. تواصل مع الدعم.';
        return { ok: false, error: msg };
      }
      noteAttempt(true);
      return { ok: true, activation: saveActivation(phone, normalized) };
    } catch {
      return { ok: false, error: 'تعذر الاتصال بخادم التفعيل. تأكد من الإنترنت وحاول مرة أخرى.' };
    }
  }

  if (!verifyCode(phone, normalized)) {
    noteAttempt(false);
    return { ok: false, error: 'الكود مش مطابق للرقم ده. راجع الكود أو اطلبه من الدعم.' };
  }
  noteAttempt(true);
  return { ok: true, activation: saveActivation(phone, normalized) };
}

/**
 * Verifies an admin URL hash (`#admin=<ip>~<exp>~<sig>`) generated locally via
 * `node tools/admin-link.mjs`. Requires valid HMAC signature, non-expired timestamp,
 * and matching public IP address.
 */
export async function verifyAdminToken(hash: string): Promise<boolean> {
  if (!hash || !hash.startsWith('#admin=')) return false;
  const parts = hash.slice(7).split('~');
  if (parts.length !== 3) return false;
  const [ip, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!ip || !Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = base32(hmacSha256(utf8(appSecret()), utf8(`admin-v1|${ip}|${expStr}`)), 16);
  if (sig !== expected) return false;
  try {
    const r = await fetch('https://api.ipify.org?format=json', { cache: 'no-store' });
    if (!r.ok) return false;
    const j = await r.json();
    return Boolean(j && j.ip === ip);
  } catch {
    return false;
  }
}

const ADMIN_PASS_HASH = 'ZFRCQQPTY2CTBEXZH04D6N7D';
const ADMIN_SS = 'an-admin-session.v1';

export function verifyAdminPassword(password: string): boolean {
  const sig = base32(hmacSha256(utf8(appSecret()), utf8(`admin-pass-v1|${(password || '').trim()}`)), 24);
  if (sig !== ADMIN_PASS_HASH) return false;
  try { sessionStorage.setItem(ADMIN_SS, '1'); } catch { /* ignore */ }
  return true;
}

export function hasAdminSession(): boolean {
  try { return sessionStorage.getItem(ADMIN_SS) === '1'; } catch { return false; }
}

export function clearAdminSession(): void {
  try { sessionStorage.removeItem(ADMIN_SS); } catch { /* ignore */ }
}

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return true;
  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
  return navigator.maxTouchPoints > 1 && typeof window !== 'undefined' && window.innerWidth <= 1024;
}

export async function verifySession(phone: string): Promise<boolean> {
  if (!VERIFY_URL || !phone) return true;
  try {
    const r = await fetch(`${VERIFY_URL.replace(/\/$/, '')}/check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone, device: deviceId() }),
      cache: 'no-store',
    });
    if (!r.ok) return true;
    const j = await r.json();
    if (j && j.valid === false) {
      clearActivation();
      return false;
    }
    return true;
  } catch {
    return true;
  }
}
