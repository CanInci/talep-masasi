const { createPool } = require('./db');
const { initExtended, seedExtendedData } = require('./db-extended');
const { createApp } = require('./app');

(async () => {
  if (!process.env.SESSION_SECRET) {
    console.warn('⚠️  UYARI: SESSION_SECRET tanımlı değil; yeniden başlatmada oturumlar kapanır.');
  }

  console.log('🚀 Talep Masası başlatılıyor...\n');

  const pool = createPool();

  // Genişletilmiş veritabanını başlat
  console.log('📊 Veritabanı şeması kontrol ediliyor...');
  await initExtended(pool);

  // Başlangıç verilerini kontrol et ve ekle
  const categoryCount = await pool.query('SELECT COUNT(*) as n FROM categories');
  if (Number(categoryCount.rows[0].n) === 0) {
    console.log('🌱 Başlangıç verileri ekleniyor...');
    await seedExtendedData(pool);
  }

  const port = process.env.PORT || 3000;
  const app = createApp(pool);

  app.listen(port, () => {
    console.log('\n✅ Talep Masası hazır!');
    console.log(`\n🌐 Uygulama çalışıyor: http://localhost:${port}`);
    console.log('\n📋 Kullanılabilir özellikler:');
    console.log('  • Talep yönetimi (oluşturma, düzenleme, durum takibi)');
    console.log('  • Kategori sistemi (ana + alt kategoriler)');
    console.log('  • Dosya yükleme (her talebe çoklu dosya)');
    console.log('  • İç notlar (sadece IT görsün)');
    console.log('  • Hazır yanıt şablonları');
    console.log('  • Bilgi bankası (self-servis)');
    console.log('  • SLA takibi ve uyarıları');
    console.log('  • Varlık yönetimi');
    console.log('  • Zaman takibi');
    console.log('  • Audit log (tüm işlem geçmişi)');
    console.log('  • Webhook entegrasyonları (Teams/Slack)');
    console.log('  • Raporlama ve analitik');
    console.log('  • Gelişmiş arama ve filtreleme');
    console.log('  • Toplu işlemler\n');
  });
})().catch(err => {
  console.error('❌ Başlatma hatası:', err);
  process.exit(1);
});
