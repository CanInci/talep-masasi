const fs = require('fs');
const path = require('path');
const { createPool } = require('../db-extended');

async function loadSQLFile(pool, filePath, description) {
  console.log(`\n📄 ${description} yükleniyor...`);

  try {
    const sql = fs.readFileSync(filePath, 'utf8');
    await pool.query(sql);
    console.log(`✅ ${description} başarıyla yüklendi!`);
    return true;
  } catch (err) {
    console.error(`❌ ${description} yüklenemedi:`);
    console.error(`   Hata: ${err.message}`);
    if (err.code) console.error(`   Kod: ${err.code}`);
    if (err.detail) console.error(`   Detay: ${err.detail}`);
    if (err.hint) console.error(`   İpucu: ${err.hint}`);
    return false;
  }
}

async function main() {
  console.log('🚀 Örnek veriler yükleniyor...\n');
  console.log('=' .repeat(50));

  const pool = createPool();

  const files = [
    {
      path: path.join(__dirname, '..', 'database', 'sample-kb-articles.sql'),
      description: 'KB Makaleleri (10 makale)'
    },
    {
      path: path.join(__dirname, '..', 'database', 'sample-canned-responses.sql'),
      description: 'Hazır Yanıt Şablonları (10 şablon)'
    }
  ];

  let successCount = 0;
  let failCount = 0;

  for (const file of files) {
    if (!fs.existsSync(file.path)) {
      console.log(`⚠️  Dosya bulunamadı: ${file.path}`);
      failCount++;
      continue;
    }

    const success = await loadSQLFile(pool, file.path, file.description);
    if (success) {
      successCount++;
    } else {
      failCount++;
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log(`\n📊 Sonuç: ${successCount} başarılı, ${failCount} başarısız`);

  if (successCount > 0) {
    console.log('\n🎉 Örnek veriler yüklendi!');
    console.log('\n💡 Şimdi yapabileceklerin:');
    console.log('   • Bilgi Bankası: http://localhost:3000/kb');
    console.log('   • Hazır Yanıtlar: Admin paneli > Ayarlar > Hazır Yanıtlar');
    console.log('   • Talep detayında "Hazır Yanıt" butonu (IT kullanıcısı)');
  }

  await pool.end();
}

main().catch(err => {
  console.error('\n💥 Beklenmeyen hata:', err);
  process.exit(1);
});
