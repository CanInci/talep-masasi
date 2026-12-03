// Genişletilmiş veritabanını başlatma scripti
const { createPool, initExtended, seedExtendedData } = require('../db-extended');

(async () => {
  console.log('🔧 Genişletilmiş veritabanı başlatılıyor...\n');

  try {
    const pool = createPool();

    console.log('📊 Tablolar oluşturuluyor...');
    await initExtended(pool);

    console.log('🌱 Başlangıç verileri ekleniyor...');
    await seedExtendedData(pool);

    console.log('\n✅ Genişletilmiş veritabanı hazır!');
    console.log('\nOluşturulan modüller:');
    console.log('  • Kategori yönetimi (ana + alt kategoriler)');
    console.log('  • Dosya yükleme sistemi');
    console.log('  • İç notlar ve hazır yanıtlar');
    console.log('  • Bilgi bankası (KB)');
    console.log('  • SLA politikaları ve takibi');
    console.log('  • Varlık/envanter yönetimi');
    console.log('  • Zaman takibi');
    console.log('  • Audit log sistemi');
    console.log('  • Webhook entegrasyonları');
    console.log('  • E-posta entegrasyonu');
    console.log('  • Raporlama ve analitik');
    console.log('  • Gelişmiş arama');
    console.log('  • Lokasyon ve departman yönetimi');

    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('❌ Hata:', err.message);
    process.exit(1);
  }
})();
