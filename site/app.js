// ============================================================
//  site/app.js
//  كود المتصفح للنسخة الثابتة. مافيهوش أي مفتاح.
//  بيقرا ملف JSON جاهز، والملف ده اتبنى على GitHub Actions.
// ============================================================

const infoList = document.getElementById('info');
const citiesBox = document.getElementById('cities');
const genLine = document.getElementById('gen');

function addLine(text) {
  const li = document.createElement('li');
  li.textContent = text;
  infoList.appendChild(li);
}

function addStatus(ok, text) {
  const li = document.createElement('li');
  li.appendChild(el('span', 'dot ' + (ok ? 'ok' : 'warn')));
  li.appendChild(document.createTextNode(text));
  infoList.appendChild(li);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });
}

function cityCard(city) {
  const card = el('article', 'card city');

  const head = el('div', 'city-head');
  head.appendChild(el('h2', null, city.label));
  if (city.demo) head.appendChild(el('span', 'badge', 'بيانات تجريبية'));
  card.appendChild(head);

  if (!city.ok) {
    card.appendChild(el('p', 'error', 'خطأ: ' + (city.error || ('HTTP ' + city.status))));
    card.appendChild(
      el('p', 'hint', 'غالبًا المفتاح لسه مش مفعّل، أو اتكتب بالغلط. OpenWeather بياخد من 10 دقايق لساعتين لحد ما المفتاح الجديد يشتغل.')
    );
    return card;
  }

  card.appendChild(el('div', 'temp', city.temp + '°'));
  card.appendChild(el('p', null, (city.city || '') + ' — ' + city.description));
  card.appendChild(
    el('p', 'meta', 'بتحس بـ ' + city.feelsLike + '° · الرطوبة ' + city.humidity + '% · الرياح ' + city.wind + ' م/ث')
  );
  if (city.note) card.appendChild(el('p', 'hint', city.note));
  return card;
}

async function load() {
  infoList.textContent = '';
  citiesBox.textContent = '';
  try {
    const res = await fetch('./data/weather.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' على data/weather.json');
    const data = await res.json();

    addStatus(
      data.key_present,
      data.key_present ? 'المفتاح موجود في GitHub Secrets' : 'مفيش مفتاح في الـ Secrets (بيانات تجريبية)'
    );
    addLine('المصدر: ' + (data.source || 'GitHub Actions'));
    addLine('المفتاح ما دخلش المتصفح: الصفحة بتقرا ملف JSON جاهز بس');

    if (data.run_url) {
      const li = document.createElement('li');
      const a = el('a', null, 'شوف الـ run اللي بنى الملف ده');
      a.href = data.run_url;
      a.target = '_blank';
      a.rel = 'noreferrer';
      li.appendChild(a);
      infoList.appendChild(li);
    }

    for (const city of data.cities || []) citiesBox.appendChild(cityCard(city));

    genLine.textContent = 'آخر تحديث: ' + formatDate(data.generated_at) + ' (بيتحدث تلقائيًا كل 3 ساعات)';
  } catch (err) {
    addLine('مش قادر أقرا data/weather.json: ' + err.message);
    genLine.textContent = '';
  }
}

load();
