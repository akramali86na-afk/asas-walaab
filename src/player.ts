// Audio engine: streams mp3 clips from /audio/... (no base64 in the bundle),
// decodes via WebAudio when possible and falls back to an <audio> element.
import { CLIP_KEYS, VOICE_PACKS, DEFAULT_PACK, clipUrl } from './clips';
import { quranUrl } from './audio';
import type { Item } from './data';

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

const PACK_LS = 'an-voice.v3';

/** Which clip keys each pack actually ships (filled by warmAudioIndexes). */
const packKeys = new Map<string, Set<string>>();

/** Loads /audio/<pack>/index.json so we never request a clip a pack doesn't have. */
export function warmAudioIndexes() {
  for (const p of VOICE_PACKS) {
    if (packKeys.has(p.id)) continue;
    fetch(import.meta.env.BASE_URL + p.base + 'index.json', { cache: 'force-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j && Array.isArray(j.keys)) packKeys.set(p.id, new Set(j.keys)); })
      .catch(() => { /* fall back to per-request 404 handling */ });
  }
}

/** URL for a key in a pack, skipping straight to v1 when the pack lacks it. */
function urlFor(key: string, pack: string): string {
  const idx = packKeys.get(pack);
  if (pack === 'v1') return clipUrl(key, 'v1');
  if (idx && !idx.has(key)) return clipUrl(key, 'v1');
  return clipUrl(key, pack);
}

export function getPack(): string {
  try {
    const p = localStorage.getItem(PACK_LS);
    if (p && VOICE_PACKS.some((v) => v.id === p)) return p;
  } catch { /* ignore */ }
  return DEFAULT_PACK;
}
export function setPack(id: string) {
  try { localStorage.setItem(PACK_LS, id); } catch { /* ignore */ }
}

const arPref = (v: SpeechSynthesisVoice) => {
  const l = v.lang.toLowerCase().replace('_', '-'); const n = v.name.toLowerCase();
  if (l === 'ar-eg') return 0;
  if (/egypt|مصر|hoda|shakir|salma/.test(n)) return 1;
  if (l.startsWith('ar')) return 2;
  return 9;
};

export function say(text: string, lang: string) {
  if (!canSpeak) return;
  try {
    const s = window.speechSynthesis; s.cancel();
    const isAr = lang.toLowerCase().startsWith('ar');
    const u = new SpeechSynthesisUtterance(text); u.lang = isAr ? 'ar-EG' : lang; u.rate = isAr ? 0.85 : 0.8; u.pitch = 1.1;
    const vs = s.getVoices();
    const v = isAr ? vs.filter((x) => arPref(x) < 9).sort((a, b) => arPref(a) - arPref(b))[0]
      : vs.find((x) => x.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
    if (v) { u.voice = v; if (isAr) u.lang = v.lang; }
    s.speak(u);
  } catch { /* no voice available */ }
}

/* ---------- WebAudio ---------- */
let actx: AudioContext | null = null;
const bufCache = new Map<string, AudioBuffer>();
export type Handle = { stop: () => void };

export function unlockAudio() {
  try {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (AC && !actx) actx = new AC();
    if (actx) {
      if (actx.state !== 'running') actx.resume();
      const b = actx.createBuffer(1, 1, 22050); const n = actx.createBufferSource(); n.buffer = b; n.connect(actx.destination); n.start(0);
    }
  } catch { /* ignore */ }
}

const logA = (m: string) => {
  try {
    const de = document.documentElement;
    de.setAttribute('data-audiolog', ((de.getAttribute('data-audiolog') || '') + ' | ' + m).split(' | ').slice(-20).join(' | '));
  } catch { /* ignore */ }
};

async function fetchBuffer(ctx: AudioContext, src: string): Promise<AudioBuffer> {
  const r = await fetch(src, { cache: 'force-cache' });
  if (!r.ok) throw new Error('http-' + r.status);
  const ab = await r.arrayBuffer();
  return await ctx.decodeAudioData(ab);
}

export function playClip(src: string, onEnd: () => void, onFail: (why: string) => void, onStatus: (s: string) => void): Handle {
  let dead = false; let done = false; let node: AudioBufferSourceNode | null = null; let html: HTMLAudioElement | null = null; let url = '';
  const timers: number[] = [];
  const finish = () => { if (done || dead) return; done = true; onEnd(); };
  const fail = (why: string) => { if (done || dead) return; done = true; logA('fail ' + why); onFail(why); };
  const h: Handle = {
    stop: () => {
      dead = true; timers.forEach(clearTimeout);
      try { node?.stop(); } catch { /* ignore */ }
      try { html?.pause(); } catch { /* ignore */ }
      if (url) URL.revokeObjectURL(url);
    },
  };
  let triedHtml = false;

  const viaHtml = (why: string) => {
    if (dead || done || triedHtml) return; triedHtml = true;
    logA('html after ' + why);
    try {
      url = src;
      const a = new Audio(src); html = a; a.volume = 1; a.muted = false;
      a.onended = () => finish();
      a.onerror = () => fail('html-error-' + (a.error ? a.error.code : '?') + ' after ' + why);
      onStatus('html');
      const p = a.play(); if (p && p.catch) p.catch((e: any) => fail('html-play-' + (e && e.name) + ' after ' + why));
      timers.push(window.setTimeout(() => { if (!done && !dead && (a.paused || a.currentTime < 0.05)) fail('html-stuck after ' + why); }, 1800));
    } catch (e: any) { fail('html-exc-' + (e && e.name) + ' after ' + why); }
  };

  if (!actx) { viaHtml('no-webaudio'); return h; }
  const ctx = actx;

  const go = (buf: AudioBuffer) => {
    if (dead || done) return;
    const n = ctx.createBufferSource(); n.buffer = buf; n.connect(ctx.destination); node = n;
    n.onended = () => { if (node === n) finish(); };
    const t0 = ctx.currentTime;
    onStatus('webaudio');
    try {
      const de = document.documentElement;
      de.setAttribute('data-cliplog', ((de.getAttribute('data-cliplog') || '') + ' ' + buf.duration.toFixed(2)).trim().split(' ').slice(-30).join(' '));
    } catch { /* ignore */ }
    n.start(0);
    timers.push(window.setTimeout(() => {
      if (done || dead) return;
      if (ctx.state !== 'running' || ctx.currentTime - t0 < 0.15) {
        logA('ctx-stuck ' + ctx.state);
        node = null; try { n.onended = null; n.stop(); } catch { /* ignore */ }
        viaHtml('ctx-stuck-' + ctx.state);
      }
    }, 700));
  };

  const start = async () => {
    const cached = bufCache.get(src);
    if (cached) { go(cached); return; }
    try {
      if (ctx.state !== 'running') await ctx.resume();
      const buf = await fetchBuffer(ctx, src);
      if (dead || done) return;
      bufCache.set(src, buf);
      go(buf);
    } catch (e: any) { viaHtml((e && e.message) || 'decode-failed'); }
  };
  void start();
  return h;
}

/* ---------- clip sequencing ---------- */
let seqH: Handle | null = null;
const hasClip = (k: string) => (CLIP_KEYS as readonly string[]).includes(k);

export function speakClips(keys: string[], fallback: string, flang = 'ar-EG') {
  seqH?.stop(); seqH = null;
  try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  unlockAudio();
  const pack = getPack();
  const queue = keys.filter(Boolean);
  let i = 0;
  const next = () => {
    if (i >= queue.length) return;
    const key = queue[i++];
    if (!hasClip(key)) { say(fallback, flang); return; }
    const attempt = (url: string, allowFallback: boolean) => {
      seqH = playClip(url, () => setTimeout(next, 80), () => {
        if (allowFallback && pack !== 'v1') attempt(clipUrl(key, 'v1'), false);
        else say(fallback, flang);
      }, () => { /* status */ });
    };
    attempt(urlFor(key, pack), true);
  };
  next();
}

export function safeClips(keys: string[], fallback: string) {
  try { speakClips(keys, fallback); } catch { /* audio must never break a tap */ }
}

export const sayItem = (it: Item) => {
  try { if (!it.clip) say(it.speak, it.lang); else speakClips(it.clip, it.speak, it.lang); } catch { /* ignore */ }
};
export const sayQ = (p: { speak: string; clip?: string[] }, lang: string) => {
  try { if (p.clip) speakClips(p.clip, p.speak, lang); else say(p.speak, lang); } catch { /* ignore */ }
};

export const OK_LINES: [string, string][] = [['ok1', 'برافو عليك!'], ['ok2', 'شاطر، ممتاز!'], ['ok3', 'أحسنت يا بطل!']];
export const NO_LINES: [string, string][] = [['no1', 'جرّب تاني'], ['no2', 'قريب! حاول كمان مرّة']];
export const randOf = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function playSurahAyah(surah: number, ayah: number, cb: { onEnd: () => void; onFail: (why: string) => void; onStatus: (s: string) => void }) {
  const key = String(surah).padStart(3, '0') + String(ayah).padStart(3, '0');
  return playClip(quranUrl(key), cb.onEnd, cb.onFail, cb.onStatus);
}

/** Warm the decode cache for the clips a learner is about to hear. */
export function preload(keys: string[]) {
  if (!actx) return;
  const pack = getPack();
  for (const k of keys) {
    if (!hasClip(k)) continue;
    const url = urlFor(k, pack);
    if (bufCache.has(url)) continue;
    void fetchBuffer(actx, url).then((b) => bufCache.set(url, b)).catch(() => { /* ignore */ });
  }
}
