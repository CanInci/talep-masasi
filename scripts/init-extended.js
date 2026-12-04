// Veritabanını elle hazırlamak için (sunucu açılışında zaten otomatik çalışır)
try { require('dotenv').config(); } catch (e) { /* opsiyonel */ }
const { createPool } = require('../db');
const { bootstrap } = require('../lib/bootstrap');

(async () => {
  const pool = createPool();
  try {
    await bootstrap(pool);
    console.log('✅ Veritabanı hazır (şema, geçişler, örnek veriler).');
    await pool.end();
  } catch (err) {
    console.error('❌ Hata:', err.message);
    process.exit(1);
  }
})();
