# أسّس ولعّب — AI Navigators

تطبيق تعليمي للأطفال (٤–٧ سنوات): حروف عربية، أرقام، English ABC، ألوان، أشكال، وقسم القرآن الكريم (١٨ سورة، ١٢٤ آية) بتلاوة آية-بآية ووضع حفظ. مبني بـ React 18 + Vite 5 + TypeScript، بدون أي مكتبة UI خارجية ولا أي طلب شبكة وقت التشغيل.

الهوية البصرية: كحلي عميق + أزرق سماوي + أبيض ثلجي، ولمسة ذهبية للنجوم والجوائز — مستخرجة من شعار AI Navigators في `src/photos/brand.jpg`.

---

## ١) التشغيل

```bash
npm install
npm run dev       # تطوير محلي
npm run build     # ينتج dist/ جاهز للرفع
npm run preview   # معاينة بناء الإنتاج
npm run typecheck # فحص TypeScript (اختياري)
```

- Node 20 أو أحدث.
- الرفع: أي استضافة ملفات ثابتة (Netlify / Vercel / Cloudflare Pages / GitHub Pages / استضافة عادية).
- `dist/` بيحتوي كل حاجة (الأصوات والصور والأيقونات) — مفيش اعتماد على شبكة خارجية.
- PWA: يحتاج **HTTPS** أو `localhost` عشان التثبيت يشتغل.

## ٢) التفعيل (كود مربوط برقم الموبايل) — أهم جزء تشغيلي

### إزاي تولّد كود لعميل

```bash
node tools/gen-code.mjs 01012345678          # C7EY-6AWX-4H
node tools/gen-code.mjs --verify 01012345678 C7EY-6AWX-4H
node tools/gen-code.mjs --csv codes.csv < phones.txt
```

- الكود ١٠ حروف (Crockford Base32) مقسّمة `XXXX-XXXX-XX`، ومشتق من: `HMAC-SHA256(secret, "asboo-v1|" + phone)`.
- بيتقبل الرقم بأي شكل: `01012345678` / `+201012345678` / `0020...` / أرقام عربية-هندية.
- الكود صالح لرقم واحد فقط، وبيتفعّل على **جهاز واحد** (الجهاز بيتسجّل عند أول تفعيل).
- العميل يقدر يلغي التفعيل من «الإعدادات ← إدارة» وينقل التفعيل لجهاز تاني بنفس الرقم والكود.

### السر والملفات الحساسة

| الملف | وظيفته | هل ينشر؟ |
|---|---|---|
| `private/secret.txt` | السر الخام (٦٤ hex) | **لا** — متحطهوش على استضافة ولا في git عام |
| `src/activation-key.ts` | نسخة **مشوّشة** (XOR+Base64) من السر | نعم (جوّه الـ bundle) |
| `tools/build-key.mjs` | يبني `activation-key.ts` من `private/secret.txt` | لا |
| `tools/gen-code.mjs` | مولّد الأكواد | لا |

لو غيّرت السر: عدّل `private/secret.txt` ثم `npm run key` ثم `npm run build`. **كل الأكواد القديمة هتبقى لاغية.**

### حدود القفل (اقرأها)

- القفل أوفلاين بالكامل: التحقق بيحصل في المتصفح. أي حد يقدر يفتح الـ bundle ويستخرج السر بحذر → ده **رادع قوي، مش DRM مطلق**.
- للحماية الحقيقية: حط `VERIFY_URL` في `src/license.ts` على endpoint صغير بيرد `{"valid":true}` — الكود بيسأله الأول، ولو الشبكة فشلت بيرجع للتحقق الأوفلاين.
- محاولات الكود الغلط محدودة: ٥ محاولات ثم قفل ٦٠ ثانية.

## ٣) الصوت — باكات قابلة للتبديل

الصوت كله ملفات mp3 عادية في `public/audio/`، مش base64 جوه الـ JS. النتيجة: الـ JS bundle بقى ~٢٥٠ كيلو بدل ٧ ميجا، والأصوات بتتحمّل عند الحاجة.

```
public/audio/
  clips-v1/   184 مقطع (الصوت الأصلي) + index.json
  clips-v2/   105 مقطع (Piper ar_JO-kareem-medium) + index.json + PACK.json
  quran/      124 مقطع تلاوة آية-بآية
```

- التبديل من داخل التطبيق: **الإعدادات ← صوت المقاطع** (v2 هو الافتراضي، وv1 بديل).
- أي مفتاح ناقص في باك بيرجع تلقائيًا لـ v1 (باك v2 عربي فقط؛ الإنجليزي من v1).
- لإضافة باك جديد: اعمل `public/audio/clips-vX/` فيه ملفات `.mp3` بنفس الأسماء + `index.json`، وضيفه في `VOICE_PACKS` جوه `src/clips.ts`.
- `src/clips.ts` و`src/audio.ts` بقوا manifests مولّدة — متحطش base64 فيهم تاني.

### تغيير التلاوة

استبدل `public/audio/quran/<SSSAAA>.mp3` بنفس الترقيم (٣ أرقام للسورة + ٣ للآية). راجع `CREDITS.md` قبل النشر التجاري.

## ٤) الهوية البصرية

- الأيقونات: `public/brand/logo-512.png` / `logo-192.png` / `apple-touch-icon.png` / `favicon-32.png` — مولّدة من `src/photos/brand.jpg`.
- نظام الألوان والخطوط: `src/style.css` (متغيرات CSS في `:root`).
- العنوان والأوصاف: `index.html` + `public/manifest.webmanifest`.
- نصوص المنتج والواتساب: `src/config.ts`.

## ٥) خريطة الملفات

```
src/
  App.tsx           الواجهة: الهبوط، الأقسام، الكويز، القرآن، الإعدادات
  Activation.tsx    شاشة التفعيل + اللوجو + إدارة الجهاز
  license.ts        التحقق من الكود، ربط الجهاز، الحماية من التخمين
  sha256.ts         SHA-256/HMAC نقي بدون WebCrypto
  player.ts         مشغّل الصوت (WebAudio + fallback + preload)
  clips.ts audio.ts manifests مولّدة (keys + باكات)
  data.ts           الحروف/الأرقام/الألوان/الأشكال
  quran.ts          نصوص السور (رواية حفص)
  config.ts         نصوص المنتج والواتساب
  style.css         الهوية البصرية
tools/
  gen-code.mjs      توليد أكواد التفعيل
  build-key.mjs     توليد activation-key.ts من السر
  extract-audio.mjs سحب الصوت من base64 إلى mp3 (أداة ترحيل)
  index-audio.mjs   بناء index.json لكل باك
```

## ٦) النشر على GitHub Pages (خطوة بخطوة)

> مهم: المستودع **عام** معناه أن الكود مكشوف للجميع. `private/secret.txt` مستثنى في `.gitignore` — سيب كده ومترفعهوش.

1. اعمل مستودع جديد على GitHub باسم مثلًا `asas-walaab` (Public).
2. من مجلد المشروع:
   ```bash
   git init
   git add .
   git commit -m "asas-walaab v2"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/asas-walaab.git
   git push -u origin main
   ```
   (أو ارفع `asas-walaab-v2-source.zip` من واجهة GitHub ثم فك ضغطه في المستودع — لكن استبعد `private/`.)
3. المستودع فيه `.github/workflows/deploy.yml` جاهز: بيعمل build وtypecheck ويرفع `dist` تلقائيًا.
4. من **Settings → Pages** اختر **Source: GitHub Actions** (مرة واحدة بس).
5. استنى الـ Action يخلص (تبويب Actions)، وهتلاقي الرابط:
   `https://<USERNAME>.github.io/asas-walaab/`

- البناء بيستخدم `base: './'` فكل المسارات نسبية → نفس الـ `dist` يشتغل في الجذر أو في مجلد فرعي زي Pages بدون أي تعديل.
- أي push على `main` بينشر نسخة جديدة تلقائيًا.
- بدائل أسرع: Netlify / Cloudflare Pages / Vercel — اربط المستودع، أمر البناء `npm run build`، ومجلد النشر `dist`.

## ٧) تثبيت التطبيق على الموبايل (PWA)

شرط واحد: الرابط لازم **HTTPS** (روابط GitHub Pages وNetlify وVercel كلها HTTPS).

**أندرويد (Chrome):** افتح الرابط → قائمة ⋮ → **تثبيت التطبيق / Install app** → أيقونة التطبيق تظهر مع التطبيقات.
**آيفون (Safari):** افتح الرابط في Safari → زر المشاركة ⬆️ → **إضافة إلى الشاشة الرئيسية**.
**كمبيوتر (Chrome/Edge):** أيقونة التثبيت ⊕ في شريط العنوان.

بعد التثبيت: بيفتح ملء الشاشة بدون شريط المتصفح، وبعد أول تشغيل بيشتغل **أوفلاين** (الـ `sw.js` بيخزّن الواجهة والأصوات اللي اتشغلت).

> ملاحظة: PWA مش ملف APK. لو محتاج تنشره على Google Play، الطريق الرسمي هو **TWA (Trusted Web Activity)** عبر أداة Bubblewrap — قولّي وأجهزلك ملفاتها.

## ٨) ملاحظات

- قفل الشاشة أصبح تفعيل برقم موبايل (بدل كلمة المرور القديمة). مفيش كلمة مرور في الكود.
- النجوم والمحفوظات في `localStorage` لكل جهاز؛ فيه «تصفير التقدّم» في الإعدادات.
- الترخيص الكامل للمحتوى الصوتي في `CREDITS.md` — راجعه قبل البيع.
