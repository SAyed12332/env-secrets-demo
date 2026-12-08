# مفتاح من متغير بيئة — مثال كامل

مثال صغير يوريك إزاي تقرا مفتاح (API key) من متغير بيئة، محليًا وعلى GitHub،
من غير ما المفتاح يتحط في الكود أو يترفع على الريبو.

وفيه نسختين من نفس الفكرة:

| النسخة | بتشتغل فين | مين بيكلّم OpenWeather |
| --- | --- | --- |
| **سيرفر Node** (`server.js` + `public/`) | على جهازك: `npm start` | السيرفر، والمفتاح في `process.env` |
| **موقع ثابت** (`site/` + GitHub Actions) | على GitHub Pages | الـ runner بتاع Actions، والمفتاح في `process.env` |

في الحالتين المتصفح ما بيشوفش المفتاح ولا حرف منه.

## المفتاح

الـ secret اللي اسمه `WEATHER_API_KEY` فيه مفتاحك الحقيقي من OpenWeatherMap.
لو عايز تبدّله: افتح الريبو ← **Settings** ← **Secrets and variables** ← **Actions** ←
اضغط على `WEATHER_API_KEY` ← **Update** ← الصق المفتاح الجديد ← **Save**.

نقطتين على المفتاح:

- مفتاح OpenWeatherMap الجديد بياخد من 10 دقايق لساعتين لحد ما يشتغل. لو لسه مفعّلش،
  الـ API بيرجع 401، والصفحة بتقولك كده بصراحة.
- تغيير الـ secret لوحده **مش** بيشغّل workflow جديد. الـ workflow بيشتغل مع push،
  أو من تبويب **Actions** ← **Run workflow**، أو في موعده لو عنده schedule.

## الفكرة في سطرين

الكود بيقرا المفتاح من `process.env.WEATHER_API_KEY`. محليًا القيمة بتيجي من ملف `.env`
(مش بيترفع على جيتهاب)، وعلى GitHub بتيجي من **Repository secret**.
الكود نفسه واحد في الحالتين، ومفيهوش أي مفتاح.

## الملفات

| الملف | وظيفته |
| --- | --- |
| `server.js` | سيرفر Node صغير من غير مكتبات. بيقرا `.env`، وبيستخدم المفتاح في `/api/weather` |
| `public/index.html` | صفحة النسخة اللي على السيرفر (عربي، من اليمين للشمال) |
| `public/app.js` | كود المتصفح. بيسأل سيرفرنا، ومفيهوش أي مفتاح |
| `public/style.css` | شكل الصفحة |
| `site/index.html` | صفحة النسخة الثابتة اللي بتتنشر على GitHub Pages |
| `site/app.js` | بتقرا `data/weather.json` الجاهز. مفيهاش أي مفتاح |
| `site/style.css` | شكل النسخة الثابتة |
| `scripts/build-static.js` | بيتشغل في Actions: بيجيب الطقس بالمفتاح ويكتب `data/weather.json` |
| `.env.example` | نموذج لملف `.env`. ده اللي بيترفع على جيتهاب |
| `.gitignore` | بيمنع `.env` الحقيقي إنه يترفع |
| `scripts/check-env.js` | بيتأكد إن المفتاح موجود (بيتشغل في GitHub Actions) |
| `.github/workflows/ci.yml` | بيتأكد إن الـ secret بيوصل للكود وإن السيرفر بيقوم |
| `.github/workflows/pages.yml` | بيبني الملف الثابت وينشره على GitHub Pages |

## 1) النسخة المحلية (سيرفر)

محتاج Node 18 أو أحدث (فيه `fetch` جاهز).

```bash
# 1) اجهز ملف المفتاح من النموذج
cp .env.example .env

# 2) افتح .env وحط مفتاحك مكان "حط_مفتاحك_هنا"

# 3) شغّل
npm start
```

افتح <http://localhost:3000>. لو المفتاح مش موجود، الصفحة بتشتغل ببيانات تجريبية
وبتقولك إنها تجريبية. لو موجود، بتيجي بيانات حقيقية من OpenWeatherMap.

## 2) ارفع المفتاح على GitHub

1. افتح الريبو على جيتهاب.
2. **Settings** → **Secrets and variables** → **Actions**.
3. **New repository secret**.
4. الاسم: `WEATHER_API_KEY` — القيمة: المفتاح نفسه.
5. **Add secret**.

بعد كده كل `push` بيشغّل الـ workflow من تبويب **Actions**، والمفتاح بيوصل للكود
في متغير بيئة اسمه `WEATHER_API_KEY`.

نقطتين مهمين:

- **الاسم لازم يطابق** اللي في الـ workflows بالحرف: `secrets.WEATHER_API_KEY`.
- **GitHub بيمسح قيمة الـ secret من اللوجز** لو ظهرت بالغلط، لكن ده مش سبب تطبعها.
  السكربتات في المثال بتطبع طول المفتاح بس.

## 3) النسخة الثابتة (GitHub Pages)

النسخة دي مافيهاش سيرفر خالص، وبرضه المفتاح ما بيوصلش للمتصفح:

```
GitHub Actions runner
  WEATHER_API_KEY (secret)  ──►  scripts/build-static.js  ──►  OpenWeather API
                                        │
                                        ▼
                              site/ + data/weather.json  ──►  GitHub Pages
                                        │
                                        ▼
                              المتصفح بيقرا JSON جاهز بس
```

الـ workflow اسمه `pages.yml`، وبيشتغل:

- مع كل push على `main`،
- وكمان كل 3 ساعات (schedule) عشان البيانات تفضل حديثة،
- وكمان بإيدك: تبويب **Actions** ← **نشر الموقع** ← **Run workflow**.

الموقع المنشور: <https://sayed12332.github.io/env-secrets-demo/>

الملفات اللي بتتنشر بتتبني في مجلد `_site` (مش في الريبو). الصفحة بتقرا
`data/weather.json`، والملف ده فيه بيانات الطقس بس — مافيهوش المفتاح.

**إعداد لمرة واحدة:** في الريبو ← **Settings** ← **Pages** ← **Build and deployment** ←
**Source: GitHub Actions**.

ملحوظة: GitHub Pages على ريبو **private** محتاج خطة مدفوعة، عشان كده الريبو ده **public**.
وده آمن هنا لأن مفيش أي مفتاح في الملفات: المفتاح في الـ Secrets بس، والـ Secrets مش بتتنشر
مع الريبو العام — لا في الملفات ولا في اللوجز.

## 4) إيه اللي بيحصل بالظبط

```
جهازك:        .env  ──►  process.env.WEATHER_API_KEY  ──►  server.js
GitHub:  Repository secret  ──►  env: في الـ workflow  ──►  process.env  ──►  السكربت
```

في النسختين، اللي بيكلّم OpenWeatherMap حاجة عندها المفتاح: السيرفر، أو الـ runner.
المتصفح بيكلّم السيرفر، أو بيقرا ملف JSON جاهز. افتح View Source في أي صفحة
وابحث عن المفتاح: مش موجود.

## 5) القاعدة الذهبية

**أي مفتاح بيوصل للمتصفح يبقى مفتاح مسروق.** لو حطيت المفتاح في `public/app.js`
أو `site/app.js` أو في ملف HTML، أي حد بيفتح الصفحة يقدر يشوفه من DevTools.
عشان كده المفتاح بيفضل على السيرفر أو على الـ runner، وهو اللي بيكلّم الـ API.

## 6) لو هتستضيف النسخة اللي بسيرفر

على استضافة زي Render أو Railway أو Vercel، فيه مكان اسمه **Environment Variables**
في لوحة التحكم. بتحط فيه `WEATHER_API_KEY` بنفس القيمة، والاستضافة بتوصله للسيرفر
زي GitHub بالظبط. مفيش `.env` على السيرفر.

## 7) تمرين صغير

1. غيّر قيمة `WEATHER_API_KEY` في `.env` لقيمة غلط، وشغّل السيرفر.
2. جرّب الصفحة: هتلاقي OpenWeather بيرفض الطلب (401). ده معناه إن المفتاح فعلًا
   هو اللي بيستخدم، مش حاجة تانية.
3. رجّع المفتاح الصح.

## ملاحظة على الـ workflows

- `ci.yml` بيتأكد إن الـ secret بيوصل للكود وإن السيرفر بيقوم. مش بينشر حاجة.
- `pages.yml` هو اللي بينشر الموقع الثابت على GitHub Pages.
