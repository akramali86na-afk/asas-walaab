import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalState } from '@instinct/files';
import { arabic, numbers, english, colors, shapes, Item } from './data';
import { surahs, Surah } from './quran';
import { VOICE_PACKS, CLIP_KEYS } from './clips';
import {
  canSpeak, say, speakClips, safeClips, sayItem, sayQ, playSurahAyah, preload,
  getPack, setPack, unlockAudio, OK_LINES, NO_LINES, randOf, Handle, warmAudioIndexes,
} from './player';
import {
  loadActivation, maskedPhone, clearActivation, verifyAdminToken,
  verifyAdminPassword, hasAdminSession, isMobileDevice, VERIFY_URL, verifySession,
} from './license';
import { Logo, Activation, DeviceBar } from './Activation';
import { PRODUCT, BRAND, TRAINER, TAGLINE, WHATSAPP_URL } from './config';
import brandImg from './photos/brand.jpg';

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arNum = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
const hasClip = (k: string) => (CLIP_KEYS as readonly string[]).includes(k);

type Sec = { key: string; title: string; sub: string; icon: string; tone: string; items: Item[]; kind: 'letter' | 'number' | 'color' | 'shape' };
const sections: Sec[] = [
  { key: 'ar', title: 'الحروف العربية', sub: '٢٨ حرفاً بالصورة والصوت', icon: 'أ', tone: 'gold', items: arabic, kind: 'letter' },
  { key: 'num', title: 'الأرقام', sub: 'من ١ إلى ١٠ مع عدّ النجوم', icon: '١٢٣', tone: 'sky', items: numbers, kind: 'number' },
  { key: 'en', title: 'English ABC', sub: '٢٦ حرفاً مع كلمة وصورة', icon: 'Abc', tone: 'mint', items: english, kind: 'letter' },
  { key: 'col', title: 'الألوان', sub: 'نتعرف على الألوان ونسمّيها', icon: '🎨', tone: 'coral', items: colors, kind: 'color' },
  { key: 'shp', title: 'الأشكال', sub: 'دائرة ومربع ومثلث', icon: '▲', tone: 'violet', items: shapes, kind: 'shape' },
];

/* ---------- shared bits ---------- */
function Mascot({ size = 120 }: { size?: number }) {
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 16 - Math.PI / 2; const r = i % 2 ? 34 : 58;
    return `${60 + r * Math.cos(a)},${60 + r * Math.sin(a)}`;
  }).join(' ');
  return (
    <svg className="an-mascot" width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="نجمة البوصلة">
      <defs>
        <radialGradient id="mg" cx="50%" cy="40%" r="70%"><stop offset="0" stopColor="#dff1ff" /><stop offset="1" stopColor="#2e8bff" /></radialGradient>
      </defs>
      <polygon points={pts} fill="url(#mg)" stroke="#0b3f86" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="60" cy="60" r="27" fill="#00122b" stroke="#9fd4ff" strokeWidth="4" />
      <circle cx="51" cy="56" r="5" fill="#fff" /><circle cx="69" cy="56" r="5" fill="#fff" />
      <circle cx="52" cy="57" r="2.4" fill="#00122b" /><circle cx="70" cy="57" r="2.4" fill="#00122b" />
      <path d="M50 68 Q60 77 70 68" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <circle cx="45" cy="66" r="3.5" fill="#7fd0ff" opacity=".75" /><circle cx="75" cy="66" r="3.5" fill="#7fd0ff" opacity=".75" />
    </svg>
  );
}

export const Sky = () => (
  <div className="an-sky" aria-hidden="true">
    {['✦', '★', '✧', '✦', '★', '✧', '✦', '★', '✧'].map((c, i) => <span key={i} className={'an-twinkle t' + i}>{c}</span>)}
  </div>
);

function Wa({ label = 'تواصل معنا عبر واتساب', big }: { label?: string; big?: boolean }) {
  return (
    <a className={'an-btn wa' + (big ? ' big' : '')} href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.2-.7-2.7-1.1-4.4-3.8-4.6-4-.1-.2-1.1-1.5-1.1-2.8 0-1.3.7-2 .9-2.2.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.2z" />
      </svg>
      {label}
    </a>
  );
}

/* ---------- landing ---------- */
const features = [
  { i: '📖', t: 'قسم القرآن الكريم', d: 'ثماني عشرة سورة قصيرة بتلاوة مرتّلة، آية بآية، مع وضع الحفظ.' },
  { i: '🔤', t: 'الحروف والأرقام', d: 'الحروف العربية والإنجليزية والأرقام بالصورة والصوت.' },
  { i: '🎮', t: 'ألعاب وجوائز', d: 'أسئلة قصيرة ممتعة ونجوم تشجّع الطفل على التعلّم كل يوم.' },
  { i: '🛡️', t: 'آمن للصغار', d: 'بلا إعلانات ولا روابط خارجية في التعلّم. تصميم مريح للعين.' },
];

function Landing({ onUnlock }: { onUnlock: (phone: string) => void }) {
  return (
    <div className="an-land">
      <Sky />
      <header className="an-top">
        <Logo size={44} />
        <div className="an-top-txt">
          <b>{PRODUCT}</b>
          <small>{BRAND}</small>
        </div>
      </header>

      <section className="an-hero">
        <Mascot size={128} />
        <h1>{PRODUCT}</h1>
        <p className="an-tag">{TAGLINE}</p>
        <div className="an-chips"><span>🎯 من ٤ إلى ٧ سنوات</span><span>🔊 صوت واضح</span><span>⭐ نجوم وجوائز</span></div>
      </section>

      <Activation onDone={onUnlock} />

      <section className="an-feat">
        {features.map((f) => (
          <div key={f.t} className="an-f"><span className="an-fi">{f.i}</span><div><b>{f.t}</b><p>{f.d}</p></div></div>
        ))}
      </section>

      <section className="an-about">
        <img src={brandImg} alt={`${BRAND}`} />
        <div>
          <b>من إعداد {TRAINER}</b>
          <p>مدرّب ومطوّر محتوى تعليمي ضمن مجتمع {BRAND}.</p>
        </div>
      </section>

      <footer className="an-foot">© {BRAND} · {TRAINER}</footer>
    </div>
  );
}

/* ---------- learn / quiz ---------- */
function Visual({ it, kind, size }: { it: Item; kind: Sec['kind']; size?: 'sm' }) {
  if (kind === 'color') return <div className={'an-swatch' + (size ? ' sm' : '')} style={{ background: it.color }} />;
  if (kind === 'number') return <div className="an-stars" aria-label={`${it.count} نجوم`}>{Array.from({ length: it.count! }, (_, i) => <span key={i}>⭐</span>)}</div>;
  if (kind === 'shape') return <div className="an-shape" style={{ color: ['#ff7a6b', '#3ea0ff', '#ffd23f', '#48d18d', '#ff8fc0'][Number(it.id.slice(1)) - 1] }}>{it.big}</div>;
  return <div className="an-emoji">{it.emoji}</div>;
}

function Learn({ sec, onQuiz }: { sec: Sec; onQuiz: () => void }) {
  const [i, setI] = useState(0);
  const it = sec.items[i];
  const dir = sec.key === 'en' ? 'ltr' : 'rtl';
  const go = (d: number) => { const n = (i + d + sec.items.length) % sec.items.length; setI(n); sayItem(sec.items[n]); };
  useEffect(() => { preload(sec.items.slice(0, 6).flatMap((x) => x.clip || [])); }, [sec]);
  return (
    <div className="an-card">
      <div className="an-count">{sec.kind === 'letter' ? 'الحرف' : sec.kind === 'number' ? 'الرقم' : 'العنصر'} {arNum(i + 1)} من {arNum(sec.items.length)}</div>
      {(sec.kind === 'letter' || sec.kind === 'number') && <div className="an-big" dir={dir}>{it.big}</div>}
      <Visual it={it} kind={sec.kind} />
      <div className="an-name" dir={dir}>{sec.kind === 'letter' ? it.word : it.name}</div>
      {sec.key === 'ar' && <div className="an-sub">حرف {it.name}</div>}
      <button type="button" className="an-listen" onClick={() => sayItem(it)}>🔊 استمع</button>
      <div className="an-nav"><button type="button" onClick={() => go(1)}>التالي ◀</button><button type="button" onClick={() => go(-1)}>▶ السابق</button></div>
      <button type="button" className="an-play" onClick={onQuiz}>🎮 هيا نلعب</button>
      {!canSpeak && <p className="an-note">الصوت غير متاح على هذا الجهاز.</p>}
    </div>
  );
}

type Q = { answer: Item; opts: Item[] };
const makeQs = (sec: Sec): Q[] => shuffle(sec.items).slice(0, 5).map((answer) => ({ answer, opts: shuffle([answer, ...shuffle(sec.items.filter((x) => x.id !== answer.id)).slice(0, 2)]) }));
function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

function qPrompt(sec: Sec, a: Item) {
  if (sec.key === 'ar') return { text: `بأي حرف تبدأ كلمة (${a.word})؟`, speak: `${a.word}. بأي حرف تبدأ هذه الكلمة؟`, clip: [a.clip![1], 'q_starts'] };
  if (sec.key === 'en') return { text: `${a.word} starts with which letter?`, speak: `${a.word}. Which letter does it start with?`, clip: a.clip && [a.clip[1], 'en_q'] };
  if (sec.key === 'num') return { text: 'عُدّ النجوم. كم نجمة ترى؟', speak: 'عُدّ النجوم. كم نجمة ترى؟', clip: ['q_count'] };
  if (sec.key === 'col') return { text: `أين اللون ${a.name}؟`, speak: `أين اللون ${a.name}؟`, clip: a.clip && ['q' + a.clip[0]] };
  return { text: `أين ${a.name}؟`, speak: `أين ${a.name}؟`, clip: a.clip && ['q' + a.clip[0]] };
}

function Quiz({ sec, onDone, onBack }: { sec: Sec; onDone: (stars: number) => void; onBack: () => void }) {
  const qs = useMemo(() => makeQs(sec), [sec]);
  const [n, setN] = useState(0); const [score, setScore] = useState(0);
  const [state, setState] = useState<'ask' | 'right' | 'wrong'>('ask'); const [missed, setMissed] = useState(false); const [fb, setFb] = useState('');
  const q = qs[n];
  useEffect(() => { if (n < qs.length) sayQ(qPrompt(sec, q.answer), q.answer.lang); }, [n]);
  if (n >= qs.length) {
    return (
      <div className="an-card">
        <div className="an-big">🏆</div>
        <div className="an-name">أحسنت يا بطل!</div>
        <div className="an-sub">أجبتَ {arNum(score)} من {arNum(qs.length)} إجابات صحيحة من المحاولة الأولى</div>
        <div className="an-stars">{Array.from({ length: score }, (_, i) => <span key={i}>⭐</span>)}</div>
        <button type="button" className="an-play" onClick={() => { onDone(score); onBack(); }}>احصل على نجومك ⭐</button>
      </div>
    );
  }
  const pick = (o: Item) => {
    if (state === 'right') return;
    if (o.id === q.answer.id) {
      setState('right'); if (!missed) setScore((s) => s + 1);
      const [k, tx] = randOf(OK_LINES); setFb(tx); safeClips([k], tx);
    } else {
      setState('wrong'); setMissed(true);
      const [k, tx] = randOf(NO_LINES); setFb(tx); safeClips([k], tx);
    }
  };
  return (
    <div className="an-card">
      <div className="an-count">سؤال {arNum(n + 1)} من {arNum(qs.length)}</div>
      <div className="an-q">{qPrompt(sec, q.answer).text}</div>
      {sec.kind !== 'color' && sec.kind !== 'shape' && (
        <div className="an-askvis">{sec.kind === 'number' ? <Visual it={q.answer} kind="number" /> : <div className="an-emoji">{q.answer.emoji}</div>}</div>
      )}
      <button type="button" className="an-listen" onClick={() => sayQ(qPrompt(sec, q.answer), q.answer.lang)}>🔊 استمع للسؤال</button>
      <div className="an-opts">
        {q.opts.map((o) => (
          <button type="button" key={o.id} className="an-opt" onClick={() => pick(o)} aria-label={sec.kind === 'color' || sec.kind === 'shape' ? o.name : undefined}>
            {sec.kind === 'color' ? <Visual it={o} kind="color" size="sm" /> : sec.kind === 'shape' ? <Visual it={o} kind="shape" /> : <span dir={sec.key === 'en' ? 'ltr' : 'rtl'}>{o.big}</span>}
          </button>
        ))}
      </div>
      {state === 'wrong' && <div className="an-fb bad">{fb || 'جرّب تاني'} 💪</div>}
      {state === 'right' && (
        <>
          <div className="an-fb good">🎉 {fb || 'برافو عليك!'}</div>
          <button type="button" className="an-play" onClick={() => { setN(n + 1); setState('ask'); setMissed(false); }}>
            {n + 1 === qs.length ? 'إنهاء' : 'السؤال التالي'}
          </button>
        </>
      )}
      <button type="button" className="an-link" onClick={onBack}>خروج</button>
    </div>
  );
}

/* ---------- quran ---------- */
function SurahView({ s, memo, toggleMemo }: { s: Surah; memo: boolean; toggleMemo: () => void }) {
  const [cur, setCur] = useState(-1); // -1 none, -2 bismillah
  const [playing, setPlaying] = useState(false);
  const [hide, setHide] = useState(false);
  const [err, setErr] = useState('');
  const hnd = useRef<Handle | null>(null);
  const [eng, setEng] = useState('');
  const all = useRef(false);
  const hasBism = s.n !== 1;
  useEffect(() => () => { hnd.current?.stop(); }, []);
  const stop = () => { all.current = false; hnd.current?.stop(); setPlaying(false); setCur(-1); };
  const stop0 = () => { hnd.current?.stop(); hnd.current = null; };
  const playIdx = (i: number, chain: boolean) => {
    all.current = chain; stop0(); unlockAudio();
    const surah = i === -2 ? 1 : s.n;
    const ayah = i === -2 ? 1 : i + 1;
    setCur(i); setPlaying(true); setErr(''); setEng('');
    hnd.current = playSurahAyah(surah, ayah, {
      onEnd: () => {
        const last = i === s.ayahs.length - 1;
        if (all.current && !last) playIdx(i === -2 ? 0 : i + 1, true);
        else { setPlaying(false); setCur(-1); all.current = false; }
      },
      onFail: (why) => { setErr('تعذّر تشغيل الصوت على هذا الجهاز. (' + why + ')'); setPlaying(false); },
      onStatus: (e) => setEng(e),
    });
  };
  const playAll = () => playIdx(hasBism ? -2 : 0, true);
  return (
    <div className="an-surah">
      <div className="an-shead">
        <div className="an-sname">سورة {s.name}</div>
        <div className="an-sub">{arNum(s.ayahs.length)} {s.ayahs.length <= 10 ? 'آيات' : 'آية'} · تلاوة مرتّلة</div>
      </div>
      <div className="an-ctrl">
        <button type="button" className="an-play" onClick={() => (playing ? stop() : playAll())}>{playing ? '⏹ إيقاف' : '▶ استمع للسورة كاملة'}</button>
        <div className="an-two">
          <button type="button" className={'an-tog' + (hide ? ' on' : '')} onClick={() => setHide(!hide)}>{hide ? '👁️ إظهار الآيات' : '🧠 وضع الحفظ'}</button>
          <button type="button" className={'an-tog' + (memo ? ' on' : '')} onClick={toggleMemo}>{memo ? '✅ حفظتها' : '⭐ أتممتُ حفظها'}</button>
        </div>
      </div>
      {err && <div className="an-err">{err}</div>}
      {eng && <div className="an-note" data-eng={eng}>{eng === 'webaudio' ? '🔊' : '🔉'}</div>}
      {hasBism && (
        <button type="button" className={'an-bism' + (cur === -2 ? ' act' : '')} onClick={() => playIdx(-2, false)}>
          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </button>
      )}
      <div className="an-ayahs">
        {s.ayahs.map((t, i) => (
          <button type="button" key={i} className={'an-ayah' + (cur === i ? ' act' : '')} onClick={() => playIdx(i, false)}>
            <span className="an-an">{arNum(i + 1)}</span>
            <span className={'an-at' + (hide ? ' hid' : '')}>{t}</span>
            <span className="an-ap">{cur === i && playing ? '🔊' : '▶'}</span>
          </button>
        ))}
      </div>
      <p className="an-note">نص المصحف برواية حفص عن عاصم. اضغط على أي آية لتسمعها.</p>
    </div>
  );
}

function Quran({ memos, setMemos, ready }: { memos: number[]; setMemos: (v: number[]) => void; ready: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const s = surahs.find((x) => x.n === open);
  if (s) {
    return (
      <>
        <button type="button" className="an-back2" onClick={() => setOpen(null)}>◀ كل السور</button>
        <SurahView key={s.n} s={s} memo={memos.includes(s.n)} toggleMemo={() => { if (ready) setMemos(memos.includes(s.n) ? memos.filter((x) => x !== s.n) : [...memos, s.n]); }} />
      </>
    );
  }
  return (
    <div className="an-surahs">
      <div className="an-qhead">
        <div className="an-qtitle">القرآن الكريم للأطفال</div>
        <div className="an-sub">{arNum(surahs.length)} سورة · محفوظ لديك: {arNum(memos.length)}</div>
      </div>
      {surahs.map((x, idx) => (
        <button type="button" key={x.n} className="an-srow" onClick={() => setOpen(x.n)}>
          <span className="an-sno">{arNum(idx + 1)}</span>
          <span className="an-sn"><b>{x.name}</b><small>{arNum(x.ayahs.length)} {x.ayahs.length <= 10 ? 'آيات' : 'آية'}</small></span>
          <span>{memos.includes(x.n) ? '✅' : '◀'}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- sound test + settings ---------- */
function SoundTest() {
  const [msg, setMsg] = useState('');
  return (
    <div className="an-row">
      <button
        type="button"
        className="an-listen"
        onClick={() => {
          setMsg('...'); unlockAudio();
          speakClips(['ok1'], 'اختبار الصوت');
          window.setTimeout(() => setMsg((m) => (m === '...' ? 'لو ما سمعتش حاجة: ارفع صوت الوسائط وتأكد إن الموبايل مش على الصامت.' : m)), 4000);
        }}
      >
        🔊 اختبار الصوت
      </button>
      {msg && <div className="an-note">{msg}</div>}
    </div>
  );
}

function DesktopGate({ onUnlock }: { onUnlock: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAdminPassword(pw)) { setErr(''); onUnlock(); }
    else setErr('كلمة مرور الإدارة غير صحيحة');
  };
  return (
    <div className="an-land" style={{ paddingTop: 28 }}>
      <Sky />
      <div className="an-top">
        <Logo size={44} />
        <div className="an-top-txt"><b>{PRODUCT}</b><small>{BRAND}</small></div>
      </div>
      <div className="an-settings" style={{ marginTop: 12, textAlign: 'center', padding: 22 }}>
        <div style={{ fontSize: 44, marginBottom: 8 }}>📱</div>
        <h2 style={{ margin: '0 0 8px', fontSize: 22, color: 'var(--ice)' }}>هذا التطبيق مخصص للهواتف المحمولة فقط</h2>
        <p className="an-note" style={{ fontSize: 14.5, marginBottom: 18 }}>
          يرجى فتح الرابط من هاتفك المحمول (أندرويد أو آيفون) للاستخدام.
        </p>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'start', borderTop: '1px solid rgba(0,212,255,.22)', paddingTop: 16 }}>
          <b style={{ fontSize: 14, color: 'var(--cyan-400)' }}>🔐 دخول الإدارة (من اللابتوب)</b>
          <input
            type="password"
            className="an-input"
            placeholder="أدخل باسورد الإدارة"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            dir="ltr"
          />
          {err && <div style={{ color: 'var(--bad)', fontSize: 13 }}>{err}</div>}
          <button type="submit" className="an-btn">دخول الإدارة</button>
        </form>
      </div>
    </div>
  );
}

function LiveClockBtn() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const dateStr = now.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return (
    <button type="button" className="an-tog" style={{ flex: '1 1 100%', cursor: 'default' }} title="يتجدد تلقائياً كل ثانية">
      🕒 {dateStr} · {timeStr}
    </button>
  );
}

function SubscribersBtn() {
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const load = () => {
    if (!VERIFY_URL) return;
    setLoading(true);
    fetch(`${VERIFY_URL.replace(/\/$/, '')}/stats`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => { if (j && typeof j.count === 'number') setCount(j.count); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);
  return (
    <button type="button" className="an-tog on" style={{ flex: '1 1 100%' }} onClick={load} title="اضغط للتحديث الفوري">
      👥 عدد المشتركين: {count === null ? (loading ? '...' : '—') : arNum(count)}
    </button>
  );
}

function Settings({ phone, stars, setStars, memos, setMemos }: { phone: string; stars: number; setStars: (n: number) => void; memos: number[]; setMemos: (v: number[]) => void }) {
  const [open, setOpen] = useState(true);
  const [pack, setPackState] = useState(getPack());
  if (!open) {
    return <button type="button" className="an-link tiny" onClick={() => setOpen(true)}>🛡️ لوحة الإدارة</button>;
  }
  return (
    <div className="an-settings">
      <div className="an-settings-head">
        <b>إدارة النظام (Admin)</b>
        <button type="button" className="an-link tiny" onClick={() => setOpen(false)}>تصغير</button>
      </div>
      <label className="an-field">
        <span>صوت المقاطع</span>
        <select
          className="an-input"
          value={pack}
          onChange={(e) => { setPack(e.target.value); setPackState(e.target.value); }}
        >
          {VOICE_PACKS.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
      </label>
      <SoundTest />
      <DeviceBar phone={phone} />
      <div className="an-row">
        <button type="button" className="an-btn ghost" onClick={() => { if (confirm('تصفير النجوم والمحفوظات على هذا الجهاز؟')) { setStars(0); setMemos([]); } }}>
          تصفير التقدّم
        </button>
        <span className="an-note">⭐ {stars} · 📖 {memos.length}</span>
      </div>
    </div>
  );
}

/* ---------- app shell ---------- */
type View = { key: string; mode: 'learn' | 'quiz' } | { key: 'quran' } | null;

export function App() {
  const [stars, setStars, saved] = useLocalState<number>('an-stars.v1', 0);
  const [memos, setMemos] = useLocalState<number[]>('an-memo.v1', []);
  const [phone, setPhone] = useState<string | null>(() => loadActivation()?.phone ?? null);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => hasAdminSession());
  const [view, setView] = useState<View>(null);
  const [qid, setQid] = useState(0);
  const sec = view && view.key !== 'quran' ? sections.find((s) => s.key === view.key) : undefined;
  const isQ = view?.key === 'quran';

  useEffect(() => { warmAudioIndexes(); }, []);
  useEffect(() => {
    if (!phone) return;
    let alive = true;
    verifySession(phone).then((ok) => { if (alive && !ok) setPhone(null); });
    return () => { alive = false; };
  }, [phone]);
  useEffect(() => {
    let alive = true;
    const check = () => { verifyAdminToken(window.location.hash).then((ok) => { if (alive && ok) setIsAdmin(true); }); };
    check();
    window.addEventListener('hashchange', check);
    return () => { alive = false; window.removeEventListener('hashchange', check); };
  }, []);

  if (!isMobileDevice() && !isAdmin) {
    return <div className="an-app" dir="rtl" lang="ar"><DesktopGate onUnlock={() => setIsAdmin(true)} /></div>;
  }

  if (!phone) return <div className="an-app" dir="rtl" lang="ar"><Landing onUnlock={(p) => setPhone(p)} /></div>;

  return (
    <div className="an-app an-in" dir="rtl" lang="ar">
      <Sky />
      <header className="an-head">
        <div className="an-brand">
          <Logo size={40} />
          <div>
            <div className="an-title">{PRODUCT}</div>
            <div className="an-by">{BRAND} · {TRAINER}</div>
          </div>
        </div>
        <div className="an-badge" dir="ltr">⭐ {stars}</div>
      </header>

      {!sec && !isQ && (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '8px 0 12px' }}>
            <LiveClockBtn />
            <SubscribersBtn />
          </div>
          <p className="an-hello">أهلاً بالبطل الصغير! ماذا نتعلم اليوم؟ ✨</p>
          <button type="button" className="an-quran" onClick={() => setView({ key: 'quran' })}>
            <span className="an-qi">📖</span>
            <span><b>القرآن الكريم</b><small>{arNum(surahs.length)} سورة بتلاوة مرتّلة · وضع الحفظ</small></span>
            <span className="an-go">◀</span>
          </button>
          <div className="an-grid">
            {sections.map((s) => (
              <button
                type="button"
                key={s.key}
                className={'an-tile ' + s.tone}
                onClick={() => { setView({ key: s.key, mode: 'learn' }); if (hasClip('t_' + s.key)) speakClips(['t_' + s.key], s.title); else say(s.title, s.key === 'en' ? 'en-US' : 'ar-EG'); }}
              >
                <span className="an-ico">{s.icon}</span><span className="an-tt">{s.title}</span><span className="an-ts">{s.sub}</span>
              </button>
            ))}
          </div>
          {isAdmin && <Settings phone={phone} stars={stars} setStars={setStars} memos={memos} setMemos={setMemos} />}
          <div className="an-contact"><b>هل تحتاج مساعدة أو تريد المزيد من الدروس؟</b><Wa /></div>
          <footer className="an-foot">© {BRAND} · {TRAINER}</footer>
        </>
      )}

      {(sec || isQ) && (
        <div className="an-sec">
          <div className="an-bar">
            <button type="button" className="an-back" onClick={() => setView(null)}>الرئيسية ↩</button>
            <span>{isQ ? 'القرآن الكريم' : sec!.title}</span>
          </div>
          {isQ ? (
            <div className="an-card an-qcard"><Quran memos={memos} setMemos={setMemos} ready={saved.ready} /></div>
          ) : view!.key !== 'quran' && (view as { mode: string }).mode === 'learn' ? (
            <Learn sec={sec!} onQuiz={() => { setQid((q) => q + 1); setView({ key: sec!.key, mode: 'quiz' }); }} />
          ) : (
            <Quiz key={qid} sec={sec!} onDone={(n) => { if (saved.ready) setStars(stars + n); }} onBack={() => setView({ key: sec!.key, mode: 'learn' })} />
          )}
        </div>
      )}
    </div>
  );
}
