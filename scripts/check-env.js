// ============================================================
//  scripts/check-env.js
//  سكربت بيتشغل في GitHub Actions (وكمان محليًا بـ npm run check).
//  وظيفته: يتأكد إن المفتاح وصل للسيرفر من غير ما يطبعه.
// ============================================================

const key = process.env.WEATHER_API_KEY || '';

if (!key || key === 'حط_مفتاحك_هنا') {
  console.error('❌ مفيش مفتاح WEATHER_API_KEY.');
  console.error('   محليًا: اعمله في ملف .env');
  console.error('   على GitHub: Settings → Secrets and variables → Actions → New repository secret');
  process.exit(1);
}

console.log('✅ المفتاح موجود، طوله ' + key.length + ' حرف.');
console.log('مش بنطبع المفتاح نفسه. GitHub بيمسح قيم الـ secrets من اللوجز لو ظهرت بالغلط.');
