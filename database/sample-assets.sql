-- Örnek Varlıklar Ekle
INSERT INTO assets (asset_tag, name, type, brand, model, serial_number, status, location, department, assigned_to, purchase_date, warranty_expiry, notes)
VALUES
  ('TROY-MAC-001', 'MacBook Pro 14" M3', 'Laptop', 'Apple', 'MacBook Pro 14 M3', 'C02ZL7UXMD6R', 'active', 'Merkez Ofis', 'IT', NULL, '2024-01-15', '2027-01-15', 'IT departmanı için satın alındı'),
  ('TROY-MAC-002', 'MacBook Air 13" M2', 'Laptop', 'Apple', 'MacBook Air 13 M2', 'C02ZK8BXJG5H', 'active', 'Merkez Ofis', 'Muhasebe', 2, '2024-02-10', '2027-02-10', 'Muhasebe birimi'),
  ('TROY-IPAD-001', 'iPad Pro 12.9"', 'Tablet', 'Apple', 'iPad Pro 12.9" (6. nesil)', 'DMQWL7VHQX7M', 'active', 'Mağaza 1', 'Satış', NULL, '2024-03-20', '2025-03-20', 'Mağaza demo cihazı'),
  ('TROY-MON-001', 'Studio Display', 'Monitor', 'Apple', 'Studio Display 27"', 'CK3L2HXKQ6L', 'active', 'Merkez Ofis', 'IT', NULL, '2024-01-20', '2027-01-20', '5K Retina ekran'),
  ('TROY-MON-002', 'LG UltraFine 4K', 'Monitor', 'LG', 'UltraFine 24MD4KL', 'SN12345678', 'active', 'Merkez Ofis', 'Depo', 3, '2023-11-10', '2026-11-10', 'Depo yönetimi'),
  ('TROY-PRINT-001', 'HP LaserJet Pro', 'Printer', 'HP', 'LaserJet Pro M404dn', 'VNC8K34567', 'active', 'Mağaza 1', 'Satış', NULL, '2023-08-15', '2024-08-15', 'Fatura yazıcı'),
  ('TROY-WATCH-001', 'Apple Watch Ultra', 'Phone', 'Apple', 'Watch Ultra 49mm', 'HWQL7M3NQ9P', 'active', 'Merkez Ofis', 'İK', 4, '2024-04-01', '2025-04-01', 'İK müdürü'),
  ('TROY-AIRPODS-001', 'AirPods Pro 2', 'Other', 'Apple', 'AirPods Pro (2. nesil)', 'APR2L7MNPQ9', 'active', 'Merkez Ofis', 'IT', NULL, '2024-05-10', '2025-05-10', 'IT ekibi için'),
  ('TROY-MAC-003', 'MacBook Pro 16" M2 Max', 'Laptop', 'Apple', 'MacBook Pro 16 M2 Max', 'C02ZM9BXJH6K', 'maintenance', 'Merkez Ofis', 'IT', NULL, '2023-06-20', '2026-06-20', 'Bakımda - SSD yükseltme'),
  ('TROY-IPHONE-001', 'iPhone 15 Pro Max', 'Phone', 'Apple', 'iPhone 15 Pro Max 256GB', 'FP4QL8MNPR0', 'active', 'Mağaza 2', 'Satış', NULL, '2024-06-15', '2025-06-15', 'Satış demo cihazı'),
  ('TROY-ROUTER-001', 'Cisco Catalyst Switch', 'Network', 'Cisco', 'Catalyst 2960-X', 'FCW2143L0QZ', 'active', 'Merkez Ofis', 'IT', NULL, '2023-01-10', '2028-01-10', 'Ana ağ switch'),
  ('TROY-MAC-OLD', 'MacBook Pro 2019 (Eski)', 'Laptop', 'Apple', 'MacBook Pro 15 2019', 'C02XL6TXJG5J', 'retired', 'Depo', 'IT', NULL, '2019-08-01', '2022-08-01', 'Kullanım dışı - garanti bitti');

-- Varlık ilişkileri (bazı varlıklar taleplere bağlı)
INSERT INTO asset_tickets (asset_id, ticket_id)
SELECT a.id, t.id
FROM assets a, tickets t
WHERE a.asset_tag = 'TROY-MAC-003' AND t.id = 1
LIMIT 1;
