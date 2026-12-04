// Load .env file in local development (optional on Render)
try {
  require('dotenv').config();
} catch (err) {
  // dotenv not available, using system environment variables
}

const { createPool } = require('./db');
const { init } = require('./db');
const { createApp } = require('./app');

(async () => {
  if (!process.env.SESSION_SECRET) {
    console.warn('⚠️  UYARI: SESSION_SECRET tanımlı değil; yeniden başlatmada oturumlar kapanır.');
  }

  console.log('🚀 Talep Masası başlatılıyor...\n');

  const pool = createPool();

  // Önce temel veritabanını başlat
  console.log('📊 Temel veritabanı şeması kontrol ediliyor...');
  await init(pool);

  const port = process.env.PORT || 3000;
  const app = createApp(pool);

  app.listen(port, () => {
    console.log('\n✅ Talep Masası hazır!');
    console.log(`\n🌐 Uygulama çalışıyor: http://localhost:${port}`);
    console.log('\n⚠️  NOT: Genişletilmiş özellikleri kullanmak için:');
    console.log('   npm run init-extended\n');
  });
})().catch(err => {
  console.error('❌ Başlatma hatası:', err);
  process.exit(1);
});
