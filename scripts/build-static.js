// ============================================================
//  scripts/build-static.js
//  بيتشغل جوه GitHub Actions (وكمان محليًا لو حبيت).
//  بياخد المفتاح من process.env.WEATHER_API_KEY، بيكلّم OpenWeather
//  من الـ runner، وبيكتب النتيجة في ملف JSON ثابت.
//  المفتاح نفسه عمره ما بيتكتب في أي ملف بيتنشر.
// ============================================================

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SITE_DIR = path.join(ROOT, 'site');
const OUT_DIR = path.join(ROOT, '_site');

const API_KEY = process.env.WEATHER_API_KEY || '';

// المدن اللي الملف الثابت بيجيبها. غيّرها زي ما تحب.
const CITIES = [
  { q: 'Mansoura,EG', label: 'المنصورة' },
  { q: 'Cairo,EG', label: 'القاهرة' },
  { q: 'Alexandria,EG', label: 'الإسكندرية' },
];

const DEMO = {
  temp: 18,
  feelsLike: 17,
  description: 'سماء صافية (بيانات تجريبية)',
  humidity: 65,
  wind: 3.2,
  note: 'مفيش مفتاح في الـ Secrets، فدي بيانات وهمية.',
};

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

async function fetchCity(city) {
  if (!API_KEY) {
    return { label: city.label, ok: true, demo: true, city: city.label, ...DEMO };
  }

  const url =
    'https://api.openweathermap.org/data/2.5/weather' +
    `?q=${encodeURIComponent(city.q)}&units=metric&lang=ar&appid=${API_KEY}`;

  try {
    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      // 401 = المفتاح غلط أو لسه مفعّلش. 404 = اسم المدينة مش معروف.
      return {
        label: city.label,
        ok: false,
        status: res.status,
        error: data.message || 'OpenWeather رفض الطلب',
      };
    }

    return {
      label: city.label,
      ok: true,
      demo: false,
      city: data.name,
      temp: Math.round(data.main.temp * 10) / 10,
      feelsLike: Math.round(data.main.feels_like * 10) / 10,
      description: data.weather?.[0]?.description || '',
      humidity: data.main.humidity,
      wind: data.wind?.speed ?? null,
    };
  } catch (err) {
    return { label: city.label, ok: false, error: 'مش قادر أوصل لـ OpenWeather: ' + err.message };
  }
}

(async () => {
  const cities = [];
  for (const city of CITIES) cities.push(await fetchCity(city));

  const payload = {
    generated_at: new Date().toISOString(),
    key_present: API_KEY.length > 0,
    source: process.env.GITHUB_ACTIONS === 'true' ? 'GitHub Actions' : 'تشغيل محلي',
    run_url: process.env.RUN_URL || null,
    cities,
  };

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  copyDir(SITE_DIR, OUT_DIR);
  fs.mkdirSync(path.join(OUT_DIR, 'data'), { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'data', 'weather.json'), JSON.stringify(payload, null, 2), 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '', 'utf8');

  console.log('المدينة\tالحالة');
  for (const c of cities) {
    console.log(
      `${c.label}\t${c.ok ? (c.demo ? 'بيانات تجريبية' : c.temp + '° — ' + c.description) : 'خطأ ' + (c.status || '') + ' ' + (c.error || '')}`
    );
  }
  if (!API_KEY) console.log('⚠️  مفيش WEATHER_API_KEY، فالملف فيه بيانات تجريبية.');

  const failed = cities.filter((c) => !c.ok);
  if (failed.length === cities.length && API_KEY) {
    console.log('⚠️  كل المدن رجعت خطأ. المفتاح غالبًا لسه مش مفعّل أو غلط.');
  }
})();
