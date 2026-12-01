# Credits & licensing

## 1) Quran text
- النص: رواية حفص عن عاصم، مبني على بيانات `api.alquran.cloud` / Tanzil (Tanzil Quran Text — CC BY 3.0-like terms: attribution required, no modification of the text).
- الملف: `src/quran.ts`

## 2) Quran recitation (audio) — ⚠️ needs your decision
- الملفات الحالية: `public/audio/quran/*.mp3` (١٢٤ آية، ١٨ سورة)، تلاوة الشيخ محمود خليل الحصري، مصدرها الأصلي `everyayah.com`.
- **نتيجة البحث عن تلاوة "مفتوحة المصدر" (ديسمبر ٢٠٢٦): لا يوجد مصدر يمنح ترخيصًا موثّقًا لإعادة التوزيع التجاري آية-بآية.** كل المصادر إما ساكتة عن الترخيص أو تمنع البيع صراحة:
  - `quranicaudio.com` / `verses.quran.com`: «may not use these files for commercial purposes».
  - `alquran.cloud` / `cdn.islamic.network`: استخدام شخصي وتعليمي، والاستخدام التجاري قد يعرّضك للإزالة.
  - `everyayah.com`: لا توجد صفحة شروط إطلاقًا (وهو مصدر الملفات الحالية).
  - `QUL (qul.tarteel.ai)`: ١٣١ تسجيلًا، لكن حقل الترخيص في كل صفحة هو: «We don't have copyright information for this resource.»
  - `mp3quran.net`: تحميل مجاني بدون أي بند ترخيص.
- **التوصية:** إما (أ) تسجيل خاص/تكليف مقرئ (١٢٤ آية قصيرة — التكلفة بسيطة والجودة أفضل لجمهور الأطفال)، أو (ب) الحصول على إذن كتابي من جهة/مقرئ. غيّر الملفات فقط، والكود مش هيتغير.

## 3) Voice clips
- `public/audio/clips-v2/` — مُولّدة بـ **Piper** (https://github.com/rhasspy/piper، MIT) بصوت `ar_JO-kareem-medium` من `rhasspy/piper-voices` (model card: MIT). النصوص في `public/audio/clips-v2/PACK.json`.
- `public/audio/clips-v1/` — المقاطع الأصلية المرفقة مع المشروع (TTS تجاري سابق: أصوات Algenib/Leda/Akram). **راجع شروط المزوّد قبل البيع.**

## 4) Brand
- شعار AI Navigators: `src/photos/brand.jpg` (مرفق من العميل) + الأيقونات المشتقة منه في `public/brand/`.

## 5) Fonts
- لا خطوط مضمّنة. يعتمد على خطوط النظام: `Noto Sans Arabic` / `Segoe UI` للنصوص، و`Amiri` / `Noto Naskh Arabic` لنص القرآن (خطوط حرة الترخيص عند التثبيت).
