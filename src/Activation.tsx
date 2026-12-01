import React, { useEffect, useRef, useState } from 'react';
import { activate, formatCode, lockRemaining, maskedPhone, normalizePhone, clearActivation } from './license';
import { ACTIVATION_NOTE, WHATSAPP_URL, BRAND } from './config';

export function Logo({ size = 56, ring }: { size?: number; ring?: boolean }) {
  return (
    <span className={'an-logo' + (ring ? ' ring' : '')} style={{ width: size, height: size }}>
      <img src={import.meta.env.BASE_URL + 'brand/logo-192.png'} alt={BRAND} width={size} height={size} />
    </span>
  );
}

export function Activation({ onDone }: { onDone: (phone: string) => void }) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(lockRemaining());
  const [showHelp, setShowHelp] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);
  const triedUrl = useRef(false);

  // activation links: /?phone=01012345678&code=ABCD-EFGH-JK
  useEffect(() => {
    if (triedUrl.current) return;
    triedUrl.current = true;
    const q = new URLSearchParams(location.search);
    const p = q.get('phone') || '';
    const c = q.get('code') || '';
    if (!p || !c) return;
    setPhone(p); setCode(c);
    void run(p, c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (left <= 0) return;
    const t = window.setInterval(() => setLeft(lockRemaining()), 1000);
    return () => window.clearInterval(t);
  }, [left]);

  async function run(p: string, c: string) {
    if (busy) return;
    setBusy(true); setErr('');
    const res = await activate(p, c);
    setBusy(false);
    if (res.ok && res.activation) {
      try { history.replaceState(null, '', location.pathname); } catch { /* ignore */ }
      onDone(res.activation.phone);
    } else setErr(res.error || 'تعذّر التفعيل. حاول تاني.');
  }

  const phoneOk = !!normalizePhone(phone);
  const canSend = phoneOk && formatCode(code).length === 12 && !busy && left === 0;
  const waHref = WHATSAPP_URL + (phoneOk ? '%20-%20%D8%B1%D9%82%D9%85%D9%8A%3A%20' + normalizePhone(phone) : '');

  return (
    <section className="an-gate" aria-labelledby="gate-title">
      <div className="an-gate-brand">
        <Logo size={64} ring />
        <div>
          <div className="an-wordmark">{BRAND}</div>
          <div className="an-wordmark-sub">Guiding Intelligent Future &amp; Community</div>
        </div>
      </div>

      <h2 id="gate-title">فعّل نسختك</h2>
      <p className="an-gate-sub">اكتب رقم الموبايل اللي اشتريت بيه، والكود اللي وصلك من {BRAND}.</p>

      <label className="an-field">
        <span>رقم الموبايل</span>
        <input
          className="an-input" type="tel" inputMode="tel" dir="ltr" placeholder="01xxxxxxxxx"
          value={phone} onChange={(e) => { setPhone(e.target.value); setErr(''); }} autoComplete="tel"
          aria-invalid={!!err && !phoneOk} aria-describedby="gate-err"
        />
      </label>

      <label className="an-field">
        <span>كود التفعيل</span>
        <input
          ref={codeRef}
          className="an-input an-code" type="text" dir="ltr" placeholder="XXXX-XXXX-XX"
          value={code}
          onChange={(e) => { setCode(formatCode(e.target.value)); setErr(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && canSend) void run(phone, code); }}
          autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={14}
        />
      </label>

      {err && <div className="an-err" id="gate-err" role="alert">{err}</div>}
      {left > 0 && <div className="an-err">محاولات كثيرة — استنى {left} ثانية.</div>}

      <button type="button" className="an-btn primary" disabled={!canSend} onClick={() => void run(phone, code)}>
        {busy ? 'جارٍ التفعيل…' : 'تفعيل الدخول'}
      </button>

      <button type="button" className="an-link" onClick={() => setShowHelp(!showHelp)}>
        {showHelp ? 'إخفاء' : 'مش معاك كود؟'}
      </button>
      {showHelp && (
        <div className="an-help">
          <p>الكود بيتبعت مع الشراء ومربوط برقم الموبايل. لو ضاع، كلّمنا على واتساب وهنبعتلك كود جديد.</p>
          <a className="an-btn wa" href={waHref} target="_blank" rel="noopener noreferrer">اطلب الكود على واتساب</a>
        </div>
      )}

      <p className="an-fineprint">{ACTIVATION_NOTE}</p>
    </section>
  );
}

/** Small panel to unlink the current device (seller support path). */
export function DeviceBar({ phone }: { phone: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="an-device">
      <span>مُفعّل: <b dir="ltr">{maskedPhone(phone)}</b></span>
      <button type="button" className="an-link tiny" onClick={() => setOpen(!open)}>إدارة</button>
      {open && (
        <div className="an-help">
          <p>لو عايز تنقل التفعيل لجهاز تاني، الغي التفعيل من هنا واستخدم نفس الرقم والكود على الجهاز الجديد.</p>
          <button type="button" className="an-btn ghost" onClick={() => { clearActivation(); location.reload(); }}>
            إلغاء التفعيل من هذا الجهاز
          </button>
        </div>
      )}
    </div>
  );
}
