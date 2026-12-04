// Script to add sample assets
const { createPool } = require('../db');

(async () => {
  const pool = createPool();

  console.log('📦 Örnek varlıklar ekleniyor...\n');

  try {
    // Örnek varlıklar ekle
    await pool.query(`
      INSERT INTO assets (asset_tag, name, type, brand, model, serial_number, status, location, department, purchase_date, warranty_expiry, notes)
      VALUES
        ('TROY-MAC-001', 'MacBook Pro 14" M3', 'Laptop', 'Apple', 'MacBook Pro 14 M3', 'C02ZL7UXMD6R', 'active', 'Merkez Ofis', 'IT', '2024-01-15', '2027-01-15', 'IT departmani icin satin alindi'),
        ('TROY-MAC-002', 'MacBook Air 13" M2', 'Laptop', 'Apple', 'MacBook Air 13 M2', 'C02ZK8BXJG5H', 'active', 'Merkez Ofis', 'Muhasebe', '2024-02-10', '2027-02-10', 'Muhasebe birimi'),
        ('TROY-IPAD-001', 'iPad Pro 12.9"', 'Tablet', 'Apple', 'iPad Pro 12.9" (6. nesil)', 'DMQWL7VHQX7M', 'active', 'Magaza 1', 'Satis', '2024-03-20', '2025-03-20', 'Magaza demo cihazi'),
        ('TROY-MON-001', 'Studio Display', 'Monitor', 'Apple', 'Studio Display 27"', 'CK3L2HXKQ6L', 'active', 'Merkez Ofis', 'IT', '2024-01-20', '2027-01-20', '5K Retina ekran'),
        ('TROY-MON-002', 'LG UltraFine 4K', 'Monitor', 'LG', 'UltraFine 24MD4KL', 'SN12345678', 'active', 'Merkez Ofis', 'Depo', '2023-11-10', '2026-11-10', 'Depo yonetimi'),
        ('TROY-PRINT-001', 'HP LaserJet Pro', 'Printer', 'HP', 'LaserJet Pro M404dn', 'VNC8K34567', 'active', 'Magaza 1', 'Satis', '2023-08-15', '2024-08-15', 'Fatura yazici'),
        ('TROY-WATCH-001', 'Apple Watch Ultra', 'Phone', 'Apple', 'Watch Ultra 49mm', 'HWQL7M3NQ9P', 'active', 'Merkez Ofis', 'IK', '2024-04-01', '2025-04-01', 'IK muduru'),
        ('TROY-AIRPODS-001', 'AirPods Pro 2', 'Other', 'Apple', 'AirPods Pro (2. nesil)', 'APR2L7MNPQ9', 'active', 'Merkez Ofis', 'IT', '2024-05-10', '2025-05-10', 'IT ekibi icin'),
        ('TROY-MAC-003', 'MacBook Pro 16" M2 Max', 'Laptop', 'Apple', 'MacBook Pro 16 M2 Max', 'C02ZM9BXJH6K', 'maintenance', 'Merkez Ofis', 'IT', '2023-06-20', '2026-06-20', 'Bakimda - SSD yukseltme'),
        ('TROY-IPHONE-001', 'iPhone 15 Pro Max', 'Phone', 'Apple', 'iPhone 15 Pro Max 256GB', 'FP4QL8MNPR0', 'active', 'Magaza 2', 'Satis', '2024-06-15', '2025-06-15', 'Satis demo cihazi'),
        ('TROY-ROUTER-001', 'Cisco Catalyst Switch', 'Network', 'Cisco', 'Catalyst 2960-X', 'FCW2143L0QZ', 'active', 'Merkez Ofis', 'IT', '2023-01-10', '2028-01-10', 'Ana ag switch'),
        ('TROY-MAC-OLD', 'MacBook Pro 2019 (Eski)', 'Laptop', 'Apple', 'MacBook Pro 15 2019', 'C02XL6TXJG5J', 'retired', 'Depo', 'IT', '2019-08-01', '2022-08-01', 'Kullanim disi - garanti bitti')
      ON CONFLICT (asset_tag) DO NOTHING
    `);

    console.log('✅ 12 örnek varlık eklendi!');
    console.log('   - 4 MacBook');
    console.log('   - 1 iPad Pro');
    console.log('   - 2 Monitör');
    console.log('   - 1 Yazıcı');
    console.log('   - 1 Apple Watch');
    console.log('   - 1 AirPods');
    console.log('   - 1 iPhone');
    console.log('   - 1 Network Switch\n');

    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('❌ Hata:', err.message);
    process.exit(1);
  }
})();
