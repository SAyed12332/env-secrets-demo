// ============================================================
//  app.js
//  ده الكود اللي بيشتغل في المتصفح. لاحظ: مافيهوش أي مفتاح.
//  كل اللي بيعمله إنه يسأل سيرفرنا، والسيرفر عنده المفتاح.
// ============================================================

const infoList = document.getElementById('info');
const result = document.getElementById('result');
const cityInput = document.getElementById('city');
const goButton = document.getElementById('go');

function addLine(text) {
  const li = document.createElement('li');
  li.textContent = text;
  infoList.appendChild(li);
}

// 1) نسأل السيرفر: المفتاح متحمّل ولا لأ؟
async function loadInfo() {
  infoList.textContent = '';
  try {
    const res = await fetch('/api/info');
    const data = await res.json();

    addLine(data.keyPresent ? '✅ المفتاح متحمّل على السيرفر' : '⚠️ مفيش مفتاح على السيرفر (بيانات تجريبية)');
    addLine('طول المفتاح: ' + data.keyLength + ' حرف (مش بنعرضه)');
    addLine('المصدر: ' + data.source);
    addLine('نسخة Node: ' + data.node);
  } catch (err) {
    addLine('مش قادر أكلم السيرفر: ' + err.message);
  }
}

// 2) نطلب الطقس من سيرفرنا
async function loadWeather() {
  const city = cityInput.value.trim() || 'المنصورة';
  goButton.disabled = true;
  result.textContent = 'بنجيب…';

  try {
    const res = await fetch('/api/weather?city=' + encodeURIComponent(city));
    const data = await res.json();

    result.textContent = '';

    if (!res.ok) {
      const p = document.createElement('p');
      p.className = 'error';
      p.textContent = 'خطأ: ' + (data.error || res.status);
      result.appendChild(p);
      return;
    }

    const temp = document.createElement('div');
    temp.className = 'temp';
    temp.textContent = data.temp + '°';
    if (data.demo) {
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = 'بيانات تجريبية';
      temp.appendChild(badge);
    }
    result.appendChild(temp);

    const lines = [
      data.city + ' — ' + data.description,
      'بتحس بـ ' + data.feelsLike + '° · الرطوبة ' + data.humidity + '% · الرياح ' + data.wind + ' م/ث',
    ];
    if (data.note) lines.push(data.note);

    for (const line of lines) {
      const p = document.createElement('p');
      p.textContent = line;
      result.appendChild(p);
    }
  } catch (err) {
    result.textContent = 'مش قادر أكلم السيرفر: ' + err.message;
  } finally {
    goButton.disabled = false;
  }
}

goButton.addEventListener('click', loadWeather);
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') loadWeather();
});

loadInfo();
loadWeather();
