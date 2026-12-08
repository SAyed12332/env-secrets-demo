// ============================================================
//  server.js
//  سيرفر صغير جدًا من غير أي مكتبات خارجية.
//  الفكرة كلها: المفتاح بيتقري من متغير بيئة (environment variable)
//  اسمه WEATHER_API_KEY، ومش مكتوب في الكود ولا في أي ملف بيترفع على جيتهاب.
// ============================================================

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// ------------------------------------------------------------
// 1) قراءة ملف .env (لو موجود)
// ------------------------------------------------------------
// محليًا: بنقرا ملف .env اللي على جهازك ونحط قيمه في process.env.
// على GitHub Actions: مفيش ملف .env خالص، والمفتاح بيوصل جاهز
// في process.env من الـ Secrets، فالدالة دي مش بتعمل حاجة.
function loadDotEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue; // سطر فاضي أو تعليق

    const eq = trimmed.indexOf('=');
    if (eq === -1) continue; // سطر مش فيه = ، مش متغير

    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();

    // نشيل علامات التنصيص لو مكتوبة حوالين القيمة
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    // لو المتغير موجود أصلًا في النظام (زي اللي جاي من GitHub) بنسيبه هو
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadDotEnv();

// ------------------------------------------------------------
// 2) المفتاح
// ------------------------------------------------------------
// هنا بس بيتقري المفتاح. ابحث في الملف ده كله عن أي مفتاح مكتوب، مش هتلاقي.
const API_KEY = process.env.WEATHER_API_KEY || '';
const PORT = Number(process.env.PORT || 3000);

const PUBLIC_DIR = path.join(__dirname, 'public');

// ------------------------------------------------------------
// 3) الـ endpoints
// ------------------------------------------------------------

// /api/info : بيقول للمتصفح المفتاح موجود ولا لأ، وطوله كام.
// لاحظ: مفيش هنا أي إرجاع للمفتاح نفسه، ولا حتى جزء منه.
async function handleInfo(res) {
  const info = {
    keyPresent: API_KEY.length > 0,
    keyLength: API_KEY.length,
    source: process.env.GITHUB_ACTIONS === 'true'
      ? 'GitHub Actions secrets'
      : '.env أو متغيرات النظام',
    node: process.version,
  };
  sendJson(res, 200, info);
}

// /api/weather?city=... : السيرفر هو اللي بيكلم OpenWeatherMap بالمفتاح.
// المتصفح بيكلم سيرفرنا بس، فالمفتاح عمره ما بيوصله.
async function handleWeather(req, res, url) {
  const city = (url.searchParams.get('city') || 'Mansoura').trim();

  // مفيش مفتاح؟ بنرجع بيانات تجريبية عشان تقدر تشوف الصفحة شغالة،
  // وبنعلّم الرد بـ demo: true عشان الواجهة تقول إنها تجريبية.
  if (!API_KEY) {
    return sendJson(res, 200, {
      demo: true,
      city,
      temp: 18,
      feelsLike: 17,
      description: 'سماء صافية (بيانات تجريبية)',
      humidity: 65,
      wind: 3.2,
      note: 'مفيش مفتاح على السيرفر، فدي بيانات وهمية. حط المفتاح في .env وشغّل السيرفر تاني.',
    });
  }

  const apiUrl =
    'https://api.openweathermap.org/data/2.5/weather' +
    `?q=${encodeURIComponent(city)}&units=metric&lang=ar&appid=${API_KEY}`;

  try {
    const apiRes = await fetch(apiUrl);
    const data = await apiRes.json();

    if (!apiRes.ok) {
      // 401 معناه إن المفتاح غلط أو لسه مفعّلش (OpenWeather بياخد وقت)
      return sendJson(res, 502, {
        error: data.message || 'OpenWeather رفض الطلب',
        status: apiRes.status,
      });
    }

    return sendJson(res, 200, {
      demo: false,
      city: data.name,
      temp: Math.round(data.main.temp * 10) / 10,
      feelsLike: Math.round(data.main.feels_like * 10) / 10,
      description: data.weather?.[0]?.description || '',
      humidity: data.main.humidity,
      wind: data.wind?.speed ?? null,
    });
  } catch (err) {
    return sendJson(res, 502, { error: 'مش قادر أوصل لـ OpenWeather: ' + err.message });
  }
}

// ------------------------------------------------------------
// 4) ملفات الموقع (public)
// ------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function serveStatic(res, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.join(PUBLIC_DIR, relative);

  // حماية بسيطة: نمنع الخروج من مجلد public بـ ../
  if (!filePath.startsWith(PUBLIC_DIR)) return sendText(res, 403, 'Forbidden');

  fs.readFile(filePath, (err, buf) => {
    if (err) return sendText(res, 404, 'Not found');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(buf);
  });
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

// ------------------------------------------------------------
// 5) السيرفر
// ------------------------------------------------------------
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/info') return handleInfo(res);
  if (url.pathname === '/api/weather') return handleWeather(req, res, url);
  if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'مفيش endpoint بالاسم ده' });

  return serveStatic(res, url.pathname);
});

server.listen(PORT, () => {
  console.log(`السيرفر شغال على http://localhost:${PORT}`);
  console.log(
    API_KEY
      ? 'المفتاح متحمّل ✅ (مش بنطبعه في اللوج)'
      : 'مفيش مفتاح ⚠️  الصفحة هتشتغل ببيانات تجريبية. اعمل .env من .env.example.'
  );
});
